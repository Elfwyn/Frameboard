import { invoke } from '@tauri-apps/api/core'
import { type Board } from '@/project/model'
import { dataUrl } from '@/project/storage/files'
import { type Args, check, Rejected } from './edits'
import { cutPlan } from '@/project/timeline/cutPlan'
import { projectBlob } from '@/export/archive'
import { compose } from '@/project/timeline/spans'
import { type SharedVideo, frameIndex } from './media'
import { frames } from '@/media/video/decode'
import { type WorkTools, playerState, render } from './inspection'

/**
 * Save an approved export through the desktop backend.
 * @param board - Current storyboard.
 * @param output - Format and rendering options.
 * @param shared - Video granted to this session, if any.
 * @param verify - Callback that rechecks access and the disk revision.
 * @param ticket - Pending write request identifier.
 * @returns A promise resolving to artifact metadata.
 */
export async function exportAsset(
  board: Board,
  output: Args,
  shared: SharedVideo | undefined,
  verify: () => Promise<void>,
  ticket: string,
) {
  const format = output.format
  if (format === 'clips') {
    check(shared, 'video_not_shared')
    const shots = cutPlan(board)
    check(
      shots.some((s) => s.clips.length),
      'not_found',
    )
    await verify()
    return invoke<Args>('api_clips', { shots, key: shared.clip.token, ticket }).catch(() => {
      throw new Rejected('export_failed')
    })
  }
  if (format === 'pdf') check(board.scenes.length, 'not_found')
  const data =
    format === 'png'
      ? (await render(board, output.id, !!output.annotated)).toDataURL('image/png')
      : await dataUrl(
          format === 'project'
            ? await projectBlob(board)
            : await (
                await import('@/export/pdf')
              ).makePdf({ ...board, scenes: compose(board.scenes).frames }, !!output.annotated),
        )
  await verify()
  const artifact = await invoke<string>('api_export', {
    format,
    data: data.split(',')[1],
    ticket,
  }).catch(() => {
    throw new Rejected('export_failed')
  })
  return { artifact }
}

/**
 * Decode a preview from the shared video.
 * @param q - Validated request fields.
 * @param shared - Video granted to this session, if any.
 * @returns A promise resolving to a reduced JPEG and frame details.
 */
export async function videoPreview(q: Args, shared?: SharedVideo) {
  check(shared, 'video_not_shared')
  check(q.sourceId === shared.id, 'not_found')
  const index = frameIndex(q, shared)
  const result = await frames(shared.clip.token, shared.source, index, 1).catch(() => {
    throw new Rejected('video_unavailable')
  })
  const url = result.get(index)
  check(url, 'video_unavailable')
  return {
    mime: 'image/jpeg',
    data: url.split(',')[1],
    frame: index + 1,
    timeUs: shared.source.times[index],
  }
}

/**
 * Apply a transport or preview command.
 * @param tools - Workspace and playback controls.
 * @param a - Operation arguments.
 * @param preview - Whether preview is active.
 * @returns A promise resolving to the current player state.
 */
export async function playback(tools: WorkTools, a: Args, preview: boolean) {
  const t = tools.transport
  const pos = (a.position as number) ?? t.time.value,
    until = (a.until as number) ?? t.total.value
  check(pos <= t.total.value && until <= t.total.value)
  if (a.kind === 'play') check(pos < until)
  if (preview) tools.player(a)
  else if (a.kind === 'pause') t.pause()
  else if (a.kind === 'play') {
    await t.play(pos, until)
    check(!t.failure.value, 'playback_failed')
  } else if (a.kind === 'rewind' || a.kind === 'seek') t.seek(a.kind === 'rewind' ? 0 : pos)
  else {
    const { shots } = t.timing.value
    check(shots.length, 'not_found')
    const i = t.index.value + (a.kind === 'next' ? 1 : -1)
    t.seek(shots[Math.max(0, Math.min(shots.length - 1, i))].start)
  }
  return playerState(t)
}
