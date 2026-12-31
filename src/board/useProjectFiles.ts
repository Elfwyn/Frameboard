import { Channel, invoke } from '@tauri-apps/api/core'
import { cutPlan } from '@/project/timeline/cutPlan'
import { tr, errorText } from '@/app/i18n'
import { clone, type Board } from '@/project/model'
import { sceneImages } from '@/project/artwork'
import { loadImages, addImage } from '@/project/storage/images'
import { parse } from '@/project/parse'
import { download } from '@/project/storage/files'
import { storeAudio } from '@/media/audio/tracks'
import { exportPreview } from '@/export/preview'
import { projectBlob } from '@/export/archive'
import type { useBoardState } from './useBoardState'
import type { useSceneActions } from './scenes/useSceneActions'
/**
 * Manage import dialogs and exports.
 * @param dependencies - Workspace files, scene actions, playback and export settings.
 * @returns File commands for the board.
 */
export function useProjectFiles(
  dependencies: ReturnType<typeof useBoardState> & ReturnType<typeof useSceneActions>,
) {
  const {
    transport,
    board,
    $q,
    exporting,
    composition,
    annotated,
    file,
    importing,
    confirm,
    checkpoint,
    galleryOpen,
  } = dependencies
  /**
   * Submit the cut plan to the native exporter and report progress.
   * @returns A promise that resolves on completion.
   */
  async function exportClips() {
    transport.pause()
    const shots = cutPlan(board.value)
    if (!shots.some((s) => s.clips.length)) {
      $q.notify({ message: tr('noVideoSources') })
      return
    }
    const progress = new Channel<[number, number]>()
    const notice = $q.notify({
      group: false,
      timeout: 0,
      spinner: true,
      message: tr('clipExport'),
      actions: [
        {
          label: tr('cancel'),
          color: 'white',
          /**
           * Cancel the running clip export.
           * @returns Nothing.
           */
          handler: () => {
            void invoke('cancel_clips')
          },
        },
      ],
    })
    /**
     * Update the clip export progress notification.
     * @param input - Completed and total clip counts ([index, total]).
     * @returns Nothing.
     */
    progress.onmessage = ([index, total]) =>
      notice({ message: tr('clipExport') + ' · ' + index + ' / ' + total })
    try {
      const result = await invoke<{
        folder: string
        written: number
        missing: number
        failed: number
        short: number
        cancelled: boolean
      } | null>('export_clips', {
        shots,
        title: board.value.title,
        destination: tr('clipDestination'),
        locate: tr('clipLocate'),
        progress,
      })
      if (!result) return
      $q.dialog({
        title: result.cancelled ? tr('clipCancelled') : tr('clipExport'),
        message:
          tr('clipSummary', {
            written: String(result.written),
            missing: String(result.missing),
            failed: String(result.failed),
            short: String(result.short),
          }) +
          ' ' +
          result.folder,
        ok: { label: tr('close'), noCaps: true },
      })
    } finally {
      notice()
    }
  }
  async function exportMovie() {
    if (!board.value.scenes.length || transport.loading.value) return
    transport.pause()
    let cancelled = false
    let previous = -1
    let notice: ReturnType<typeof $q.notify> | undefined
    try {
      const saved = await exportPreview(clone(board.value), (percent) => {
        if (cancelled) return false
        if (percent === previous) return true
        previous = percent
        const message = tr('mp4Export') + ' · ' + percent + ' %'
        if (!notice) {
          notice = $q.notify({
            group: false,
            timeout: 0,
            spinner: true,
            message,
            actions: [
              {
                label: tr('cancel'),
                color: 'white',
                handler: () => {
                  cancelled = true
                },
              },
            ],
          })
        } else notice(percent === 100 ? { message, actions: [] } : { message })
        return true
      })
      if (saved) $q.notify({ type: 'positive', message: tr('mp4Saved') })
      else if (cancelled) $q.notify({ message: tr('clipCancelled') })
    } finally {
      if (!cancelled) notice?.()
    }
  }

  /**
   * Serialize or render a project in the selected format.
   * @param format - Requested export format.
   * @returns A promise that resolves on completion.
   */
  async function exportBoard(format: string) {
    if (exporting.value) return
    exporting.value = true
    try {
      if (format === 'mp4') return await exportMovie()
      if (format === 'clips') return await exportClips()
      if (format === 'pdf') {
        await (
          await import('@/export/pdf')
        ).exportPdf({ ...board.value, scenes: composition.value.frames }, annotated.value)
        return
      }
      await download(
        await projectBlob(board.value),
        (board.value.title || tr('board')) + '.frameboard.json',
      )
    } catch (e) {
      $q.notify({ type: 'negative', message: errorText(e) })
    } finally {
      exporting.value = false
    }
  }
  /**
   * Validate an imported project and request confirmation before replacement.
   * @returns A promise that resolves on completion.
   */
  async function openFile() {
    const f = file.value?.files?.[0]
    if (!f) return
    file.value!.value = ''
    importing.value = true
    try {
      const pack = JSON.parse(await f.text())
      const b: Board = parse(JSON.stringify(pack.board))
      if (b.track)
        b.track = {
          ...b.track,
          ...(await storeAudio(b.track.label, pack.assets[b.track.file], b.track.file)),
        }
      const names = new Map<string, string>()
      for (const name of sceneImages(b)) names.set(name, await addImage(pack.assets[name]))
      for (const c of b.gallery || []) c.image = names.get(c.image)!
      for (const s of b.scenes) {
        if (s.image) s.image = names.get(s.image)!
        for (const m of s.marks) if (m.layer?.image) m.layer.image = names.get(m.layer.image)!
      }
      if (b.videoSources)
        b.videoSources = Object.fromEntries(
          Object.entries(b.videoSources)
            .filter(([image]) => names.has(image))
            .map(([image, video]) => [names.get(image)!, video]),
        )
      await loadImages(b)
      confirm(
        tr('confirmOpen'),
        tr('openMessage', { name: b.title || tr('untitled') }),
        tr('open'),
        () => {
          checkpoint()
          galleryOpen.value = false
          board.value = b
        },
      )
    } catch (e) {
      $q.notify({ message: tr('openFailed') + ' ' + errorText(e), type: 'negative' })
    } finally {
      importing.value = false
    }
  }
  return { exportBoard, openFile }
}
