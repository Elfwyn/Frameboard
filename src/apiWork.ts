import { invoke } from '@tauri-apps/api/core'
import type { Ref } from 'vue'
import {
  type Board,
  type Scene,
  type Concept,
  clone,
  parse,
  images,
  sceneImages,
  dataUrl,
  call,
  addImage,
} from './model'
import { type Args, check, Rejected } from './apiEdits'
import { isLayer } from './effects'
import { cutPlan } from './cutPlan'
import { timeline } from './time'
import { compose, resizeStrip } from './spans'
import { panelRows, saveOrder } from './layerOrder'
import { generateScenes, splitScenes, alignCuts, sortedMarkers, ticks } from './rhythm'
import { analyseBeats, suggestBeats } from './beats'
import type { useTransport } from './transport'
import { type SharedVideo, frameIndex } from './apiMedia'
import { frames } from './video'
import { uuid } from './identity'
import { renderComposition } from './renderFrame'
import { language } from './i18n'
import { duplicateScene, removeScene, removeCard } from './boardActions'

export type WorkTools = {
  transport: ReturnType<typeof useTransport>
  display: Record<'annotated' | 'ribbon' | 'strips', Ref<boolean>>
  player: (action: Args) => void
  offer: (name: string, valid: () => boolean) => void
}
export function playerState(t: WorkTools['transport']) {
  return { position: t.time.value, playing: t.playing.value, length: t.total.value }
}
export function inspectBoard(board: Board, tools: WorkTools) {
  const { shots, total } = timeline(board)
  const { transport: t, display } = tools
  const { strips } = compose(board.scenes)
  const owners = new Map(board.scenes.flatMap((s) => s.marks.map((m) => [m.id, s.id] as const)))
  const layers = board.scenes.map((s, i) => {
    const levels = panelRows(s, s.marks.filter(isLayer), strips[i])
    return {
      id: s.id,
      order: levels.map((m) => m?.id ?? null),
      ownerIds: levels.map((m) => (m ? owners.get(m.id) : null)),
    }
  })
  const cuts = cutPlan(board).map(({ startUs, durationUs, headUs, tailUs, clips }) => ({
    startUs,
    durationUs,
    headUs,
    tailUs,
    clips: clips.map(({ role, source }) => ({
      role,
      frame: source.frame,
      timeUs: source.timeUs,
      offsetUs: source.offsetUs ?? 0,
    })),
  }))
  return {
    offset: board.offset,
    columns: board.columns ?? [],
    timeline: shots,
    total,
    layers,
    cuts,
    markers: board.track?.markers ?? [],
    trackLoaded: !!t.peaks.value,
    audioSeconds: t.length.value,
    ...playerState(t),
    annotated: display.annotated.value,
    ribbon: display.ribbon.value,
    strips: display.strips.value,
    language: language.value,
  }
}
export function beats(board: Board, t: WorkTools['transport'], q: Args) {
  const peaks = t.peaks.value
  check(board.track && peaks && !t.loading.value, 'no_audio')
  const analysis = analyseBeats(peaks)
  const bpm = (q.bpm as number) ?? analysis.bpm
  const duration = t.length.value
  check(q.anchor === undefined || (q.anchor as number) < duration)
  let proposals = bpm
    ? suggestBeats(
        analysis.attacks,
        bpm,
        (q.every as number) ?? 4,
        q.anchor as number | undefined,
      ).filter((v) => v < duration)
    : []
  if (q.nearCuts) proposals = alignCuts(board, proposals).matched
  const existing = new Set(
    (board.track.markers ?? []).flatMap((v) => [ticks(v) - 1, ticks(v), ticks(v) + 1]),
  )
  return { estimatedBpm: analysis.bpm, bpm, proposals: proposals.filter((v) => !existing.has(ticks(v))) }
}
function scene(b: Board, id: unknown) {
  const s = b.scenes.find((s) => s.id === id)
  check(s, 'not_found')
  return s
}
async function render(b: Board, id: unknown, annotated = false) {
  const index = b.scenes.indexOf(scene(b, id))
  return renderComposition(compose(b.scenes).frames[index], b.scenes, annotated)
}
export async function composition(b: Board, q: Args, draft?: import('./sharedDraft').Draft) {
  const scenes = draft
    ? b.scenes.map((s, i) => (s.id === draft.scene.id ? draft.scene : (draft.linked[i] ?? s)))
    : b.scenes
  const full = await render({ ...b, scenes }, q.id, !!q.annotated)
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 720
  canvas.getContext('2d')!.drawImage(full, 0, 0, 1280, 720)
  return {
    mime: 'image/jpeg',
    width: 1280,
    height: 720,
    data: canvas.toDataURL('image/jpeg', 0.9).split(',')[1],
  }
}

export async function boardEdit(
  original: Board,
  q: Args,
  tools: WorkTools,
  verify: () => Promise<void>,
) {
  const b = clone(original),
    rows = b.scenes
  const action = q.action as Args
  let select: string | undefined, galleryId: string | undefined, affected: string | undefined
  const { shots, total } = timeline(b)
  switch (q.op) {
    case 'project':
      Object.assign(b, q.settings)
      break
    case 'duplicate': {
      const source = scene(b, q.id),
        copy = duplicateScene(source)
      rows.splice(rows.indexOf(source) + 1, 0, copy)
      select = affected = copy.id
      break
    }
    case 'delete': {
      const s = scene(b, q.id)
      const i = rows.indexOf(s)
      check(
        !rows.some((r) =>
          r.marks.some(
            (m) => m.layer?.locked && (r === s || m.layer.source === s.id || m.layer.through === s.id),
          ),
        ),
        'locked',
      )
      removeScene(rows, s.id)
      select = rows[Math.min(i, rows.length - 1)]?.id
      break
    }
    case 'set_start': {
      const i = rows.indexOf(scene(b, q.id))
      const delta = ticks(q.start as number) - (i ? ticks(shots[i - 1].start) : 0)
      check(delta >= (i ? 1 : 0) && delta <= 8640000)
      if (i) rows[i - 1].duration = delta / 100
      else b.offset = delta / 100
      break
    }
    case 'split': {
      const times = q.times as number[]
      check(times.every((t) => t > b.offset && t < total))
      b.scenes = splitScenes(b, times)
      break
    }
    case 'gallery': {
      const c = b.gallery?.find((g) => g.id === q.galleryId)
      check(c, 'not_found')
      if (action.remove) removeCard(b, c)
      else c.title = action.rename as string
      break
    }
    case 'collect': {
      const s = scene(b, q.id)
      const png = (await render(b, q.id, !!q.annotated)).toDataURL('image/png')
      await verify()
      const c: Concept = {
        id: uuid(),
        title: (q.title as string) ?? s.title,
        image: await addImage(png),
      }
      b.gallery ??= []
      b.gallery.push(c)
      galleryId = c.id
      break
    }
    case 'order':
    case 'span': {
      const s = scene(b, q.id),
        strips = compose(rows).strips[rows.indexOf(s)]
      const bar = strips.find((v) => (v.mark?.id ?? null) === q.markId)
      if (q.op === 'span') {
        check(bar, 'not_found')
        check(!bar.mark?.layer.locked, 'locked')
        const first = rows.indexOf(scene(b, q.firstId)),
          last = rows.indexOf(scene(b, q.lastId))
        check(first <= last)
        resizeStrip(rows, bar, first, last)
      } else {
        const levels = panelRows(s, s.marks.filter(isLayer), strips)
        const index = levels.findIndex((m) => (m?.id ?? null) === q.markId)
        check(index >= 0, 'not_found')
        check(!levels[index]?.layer.locked, 'locked')
        const to = (q.position as number) - 1
        check(to < levels.length)
        check(index !== to, 'unchanged')
        levels.splice(to, 0, levels.splice(index, 1)[0])
        saveOrder(s, levels)
      }
      break
    }
    case 'rhythm': {
      check(b.track, 'no_audio')
      if (action.kind === 'remove_audio') {
        delete b.track
        break
      }
      const length = tools.transport.length.value
      check(length >= 0.03 && !tools.transport.loading.value, 'no_audio')
      const markers = b.track.markers ?? []
      if (action.kind === 'merge' || action.kind === 'replace') {
        const times = action.times as number[]
        check(times.every((t) => ticks(t) > 0 && ticks(t) < ticks(length)))
        const next = sortedMarkers(action.kind === 'merge' ? [...markers, ...times] : times, length)
        check(next.length <= 4096)
        b.track.markers = next
      } else if (action.kind === 'align') b.scenes = alignCuts(b, markers).scenes
      else if (action.kind === 'split') b.scenes = splitScenes(b, markers)
      else {
        check(!rows.some((s) => s.marks.some((m) => m.layer?.locked)), 'locked')
        b.offset = 0
        b.scenes = generateScenes(markers, length)
        select = b.scenes[0].id
      }
      break
    }
    default:
      throw new Rejected('invalid')
  }
  check(JSON.stringify(original) !== JSON.stringify(b), 'unchanged')
  parse(JSON.stringify(b))
  return { b, select, affected, galleryId }
}
export async function projectBlob(board: Board) {
  const assets = Object.fromEntries(Array.from(sceneImages(board), (name) => [name, images[name]]))
  const track = board.track
  if (track) assets[track.file] = await call('read_audio', { name: track.file })
  return new Blob([JSON.stringify({ board, timeline: timeline(board).shots, assets })], {
    type: 'application/json',
  })
}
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
                await import('./pdf')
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
