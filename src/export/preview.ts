import { invoke } from '@tauri-apps/api/core'
import { tr } from '@/app/i18n'
import { type Board, type Scene } from '@/project/model'
import { compose } from '@/project/timeline/spans'
import { timeline } from '@/project/timeline/time'
import { cameraCrop, transitionAt, transitionTime } from '@/project/timeline/motion'
import { drawLayers, renderComposition } from './renderFrame'

const width = 1280
const height = 720

function surface() {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { alpha: false })!
}

/** Cache the still artwork separately from camera movement and timed overlays. */
async function prepare(scene: Scene, scenes: Scene[]) {
  const marks = scene.marks.filter((mark) => mark.type === 'pen')
  const art = await renderComposition({ ...scene, marks }, scenes, false)
  const layers = scene.marks.some((m) => m.layer)
  const moving = layers || scene.marks.some((m) => ['arrow', 'start', 'zoom'].includes(m.type))
  const ctx = surface()
  let previous: number | undefined
  async function picture(t: number) {
    if (previous !== undefined && (!moving || previous === t)) return ctx.canvas
    const { x, y, size } = cameraCrop(scene, t)
    ctx.drawImage(
      art,
      x * art.width,
      y * art.height,
      size * art.width,
      size * art.height,
      0,
      0,
      width,
      height,
    )
    if (layers) await drawLayers(ctx, scene, scenes, t)
    previous = t
    return ctx.canvas
  }
  return { scene, moving, picture }
}

function incoming(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  effect: ReturnType<typeof transitionAt>,
) {
  ctx.save()
  const { polygon, radius } = effect
  if (polygon || radius) {
    ctx.beginPath()
    if (polygon) for (const [x, y] of polygon) ctx.lineTo(x * width, y * height)
    // CSS circle percentages use the normalized diagonal.
    if (radius)
      ctx.arc(width / 2, height / 2, (radius * Math.hypot(width, height)) / Math.SQRT2, 0, 2 * Math.PI)
    ctx.clip()
  }
  ctx.globalAlpha = effect.opacity
  ctx.drawImage(image, Math.round(effect.incomingX * width), 0)
  ctx.restore()
}

/** Sample the preview clock independently of wall time, playback and display refresh. */
export async function* previewFrames(board: Board, fps: number) {
  const { shots, total } = timeline(board)
  const { frames } = compose(board.scenes)
  const count = Math.ceil((Math.round(total * 100) * fps) / 100)
  const ctx = surface()
  let current: Awaited<ReturnType<typeof prepare>> | undefined
  let next: typeof current
  let index = -1
  for (let frame = 0; frame < count;) {
    const time = frame / fps
    while (shots[index + 1]?.start <= time) index++
    let holdUntil = time
    if (index < 0) {
      ctx.fillStyle = 'black'
      ctx.fillRect(0, 0, width, height)
      holdUntil = shots[0].start
    } else {
      const scene = frames[index]
      if (current?.scene !== scene) {
        current = next?.scene === scene ? next : await prepare(scene, board.scenes)
        next = undefined
      }
      const elapsed = time - shots[index].start
      const following = frames[index + 1]
      const effect = transitionAt(scene, elapsed, following)
      ctx.drawImage(
        await current.picture(elapsed / scene.duration),
        Math.round(effect.outgoingX * width),
        0,
      )
      if (effect.composite) {
        next ??= await prepare(following, board.scenes)
        incoming(ctx, await next.picture(0), effect)
      }
      if (effect.fade) {
        ctx.globalAlpha = effect.fadeOpacity
        ctx.fillStyle = effect.fade
        ctx.fillRect(0, 0, width, height)
        ctx.globalAlpha = 1
      }
      if (!current.moving) {
        holdUntil = shots[index].end
        if (scene.transition !== 'Schnitt' && (following || effect.fade))
          holdUntil -= transitionTime(scene)
      }
    }
    // Send short runs of identical frames together. Keep cancellation responsive.
    const repeat = Math.max(1, Math.min(fps, count - frame, Math.ceil(holdUntil * fps - 1e-8) - frame))
    frame += repeat
    yield { canvas: ctx.canvas, repeat, frame, count }
  }
}

function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error(tr('mp4Failed')))), 'image/jpeg', 0.96),
  )
}

export async function exportPreview(board: Board, progress: (percent: number) => boolean) {
  const title = (board.title.trim() || tr('board')).replace(/[^\p{L}\p{N} ._-]/gu, '_').slice(0, 64)
  const fps = await invoke<number | null>('begin_preview', {
    name: title + ' - ' + tr('preview') + '.mp4',
    audio: board.track?.file,
    ticks: Math.round(timeline(board).total * 100),
  })
  if (!fps) return false
  let save = false
  try {
    if (!progress(0)) return false
    for await (const { canvas, repeat, frame, count } of previewFrames(board, fps)) {
      const bytes = await (await jpeg(canvas)).arrayBuffer()
      await invoke('preview_frame', bytes, { headers: { 'x-repeat': String(repeat) } })
      if (!progress(Math.floor((frame * 100) / count))) return false
    }
    save = true
    return true
  } finally {
    await invoke('end_preview', { save })
  }
}
