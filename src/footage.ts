import { invoke } from '@tauri-apps/api/core'
import { computed, ref, shallowRef, watch, onUnmounted, type ComputedRef } from 'vue'
import { videoTracks } from './cutPlan'
import { tr } from './i18n'
import type { Board, VideoSource } from './model'
import { useTransport } from './transport'
import { chooseClip, closeClip, desktop, frames, indexAt, inspect } from './video'
import { transitionTime } from './effects'

type Index = Awaited<ReturnType<typeof inspect>>
type FileSession = { token: string; index?: Index; failed?: boolean }
const batchSize = 16
function key(s: VideoSource) {
  return JSON.stringify([s.file, s.bytes, s.relative])
}

// The transport is the single clock. Every active slot is sampled at the same
// instant, even for several marks from one file or two overlapping scenes.
export function useFootage(board: Board, current: ComputedRef<number>) {
  const transport = useTransport()
  const { time, playing, timing } = transport
  const tracks = videoTracks(board)
  const available = tracks.some((t) => t.length)
  const enabled = ref(false)
  const filePicker = ref<HTMLInputElement>()
  const framesByScene = shallowRef(new Map<string, string[]>())
  const warning = ref('')
  const buffering = ref(false)
  const resume = ref(false)
  const running = computed(() => playing.value || resume.value)
  let files: File[] = []
  let generation = 0
  let serial = Promise.resolve()
  const sessions = new Map<string, FileSession>()
  const revision = ref(0)
  const cache = new Map<string, Map<number, string>>()
  const failed = new Set<string>()
  const pending = new Set<string>()
  let workers = 0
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
  function refresh() {
    if (!enabled.value) return
    const wanted = new Set<string>()
    const out = new Map<string, string[]>()
    const missing = new Set<string>()
    let wait = false
    const ahead: { session: FileSession; first: number }[] = []
    const now = time.value
    for (const i of [current.value, current.value + 1]) {
      const scene = board.scenes[i]
      if (!scene) break
      const shot = timing.value.shots[i]
      const previous = board.scenes[i - 1]
      const head = previous && previous.transition !== 'Schnitt' ? transitionTime(previous) : 0
      const slots: string[] = []
      out.set(scene.id, slots)
      for (const { slot, source, from, to } of tracks[i]) {
        const start = shot.start + from * scene.duration
        const end = shot.start + to * scene.duration
        const visibleFrom = from === 0 ? start - head : start
        if (now < visibleFrom - 0.8 || now > end || (to < 1 && now >= end)) continue
        const visible = now >= visibleFrom
        const session = open(source)
        const index = session.index
        if (session.failed || (index && index.times[source.frame - 1] !== source.timeUs)) {
          if (visible) missing.add(source.file)
          continue
        }
        if (!index) {
          if (visible) wait = true
          continue
        }
        // Use preceding source material during an incoming dissolve. Hold the
        // first or last image if the source cannot cover the full interval.
        const origin = source.timeUs + (source.offsetUs ?? 0)
        const pts = origin + Math.round((Math.max(now, visibleFrom) - start) * 1e6)
        const n = indexAt(index.times, pts)
        const first = Math.floor(n / batchSize) * batchSize
        const id = session.token + ':' + first
        const data = chunk(session, first, wanted)
        if (visible) {
          const frame = data?.get(n)
          if (frame) slots[slot] = frame
          else if (data || failed.has(id)) missing.add(source.file)
          else wait = true
        }
        const next = first + batchSize
        if (next < index.times.length && index.times[next] < origin + (end - start) * 1e6)
          ahead.push({ session, first: next })
      }
    }
    for (const { session, first } of ahead) chunk(session, first, wanted)
    for (const id of cache.keys()) if (!wanted.has(id)) cache.delete(id)
    buffering.value = wait
    warning.value = Array.from(missing).join(', ')
    if (wait) {
      if (playing.value) {
        resume.value = true
        transport.pause()
      }
      return
    }
    framesByScene.value = out
    if (resume.value) {
      resume.value = false
      if (now < transport.total.value) void transport.play(now)
    }
  }
  watch([time, playing, revision, enabled], refresh)
  function toggle() {
    if (buffering.value) {
      resume.value = !resume.value
      return
    }
    transport.toggle()
  }
  function seek(t: number) {
    transport.seek(t)
    if (t >= transport.total.value) resume.value = false
  }
  function clear() {
    generation++
    enabled.value = false
    buffering.value = false
    warning.value = ''
    resume.value = false
    for (const { token } of sessions.values()) void closeClip(token).catch(() => {})
    sessions.clear()
    cache.clear()
    failed.clear()
    framesByScene.value = new Map()
    files = []
  }
  function activate() {
    // Show the actual marked frame first, even if the sketch preview already ran ahead.
    transport.pause()
    transport.seek(timing.value.shots[current.value].start)
    resume.value = true
    enabled.value = true
  }
  let beforePicker = false
  function switchMode() {
    if (enabled.value) {
      const restart = resume.value
      clear()
      if (restart) void transport.play()
    } else if (desktop) activate()
    else {
      beforePicker = playing.value
      transport.pause()
      filePicker.value?.click()
    }
  }
  function picked() {
    const picker = filePicker.value!
    files = Array.from(picker.files || [])
    picker.value = ''
    if (files.length) activate()
    else if (beforePicker) void transport.play()
  }
  onUnmounted(clear)
  return {
    available,
    enabled,
    filePicker,
    picked,
    framesByScene,
    switchMode,
    buffering,
    running,
    warning,
    seek,
    toggle,
  }
}
