import type { Ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { ref } from 'vue'
import { tr } from '@/app/i18n'
import type { VideoSource } from '@/project/model'
import { chooseClip, closeClip } from './library'
import { desktop, frames, inspect } from './decode'

type Index = Awaited<ReturnType<typeof inspect>>
export type FileSession = { token: string; index?: Index; failed?: boolean }
export const batchSize = 16
/**
 * Identify a source across repeated timeline slots.
 * @param s - Source metadata.
 * @returns A stable file identity key.
 */
function key(s: VideoSource) {
  return JSON.stringify([s.file, s.bytes, s.relative])
}

/**
 * Share bounded decode jobs between concurrent layers.
 * @param enabled - Whether original footage is active.
 * @returns Video sessions and frame cache operations.
 */
export function useFrameCache(enabled: Ref<boolean>) {
  let files: File[] = []
  let generation = 0
  let serial = Promise.resolve()
  const sessions = new Map<string, FileSession>()
  const revision = ref(0)
  const cache = new Map<string, Map<number, string>>()
  const failed = new Set<string>()
  const pending = new Set<string>()
  let workers = 0
  /**
   * Reuse or initialize an approved source session.
   * @param source - Stored source metadata.
   * @returns The pending or existing session.
   */
  function open(source: VideoSource) {
    const id = key(source)
    let session = sessions.get(id)
    if (session) return session
    session = { token: crypto.randomUUID() }
    sessions.set(id, session)
    const job = session,
      epoch = generation
    // Only one native picker at a time. Never use a pathname supplied by a project.
    serial = serial.then(async () => {
      if (epoch !== generation) return
      try {
        if (desktop)
          await invoke('preview_source', { token: job.token, source, label: tr('clipLocate') })
        else {
          const file = files.find((f) => f.name === source.file && f.size === source.bytes)
          if (!file) throw Error()
          job.token = (await chooseClip(file))!.token
        }
        if (epoch !== generation) {
          void closeClip(job.token).catch(() => {})
          return
        }
        job.index = await inspect(job.token)
      } catch {
        job.failed = true
      } finally {
        if (epoch === generation) revision.value++
      }
    })
    return job
  }

  // Coalesce identical requests, bound concurrent FFmpeg processes and release
  // past batches. Recompute demand after each completion instead of queuing seeks.
  /**
   * Request a batch unless cached or already pending.
   * @param session - Source session.
   * @param first - First frame index.
   * @param wanted - Keys retained in the current pass.
   * @returns Cached frames if available.
   */
  function chunk(session: FileSession, first: number, wanted: Set<string>) {
    const id = session.token + ':' + first
    wanted.add(id)
    const ready = cache.get(id)
    if (ready || failed.has(id) || pending.has(id) || workers >= 4) return ready
    const epoch = generation
    workers++
    pending.add(id)
    const index = session.index!
    void frames(session.token, index, first, Math.min(batchSize, index.times.length - first))
      .then((data) => {
        if (epoch !== generation) return
        if (!data.size) failed.add(id)
        else cache.set(id, data)
      })
      .catch(() => {
        if (epoch === generation) failed.add(id)
      })
      .finally(() => {
        pending.delete(id)
        workers--
        if (enabled.value) revision.value++
      })
  }

  /**
   * Invalidate active jobs and release cached sources.
   * @returns Nothing.
   */
  function reset() {
    generation++
    for (const { token } of sessions.values()) void closeClip(token).catch(() => {})
    sessions.clear()
    cache.clear()
    failed.clear()
    files = []
  }
  /**
   * Retain files granted through the browser picker.
   * @param selected - Approved files.
   * @returns Nothing.
   */
  function setFiles(selected: File[]) {
    files = selected
  }
  return { open, chunk, revision, cache, failed, reset, setFiles }
}
