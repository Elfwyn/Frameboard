import { type Ref } from 'vue'
import { type Board } from '@/project/model'
import { type Args, check } from './edits'
import { isLayer } from '@/project/layers/effects'
import { cutPlan } from '@/project/timeline/cutPlan'
import { timeline } from '@/project/timeline/time'
import { compose } from '@/project/timeline/spans'
import { panelRows } from '@/project/layers/layerOrder'
import { alignCuts, ticks } from '@/project/timeline/rhythm'
import { analyseBeats, suggestBeats } from '@/media/audio/beats'
import { type useTransport } from '@/playback/transport'
import { renderComposition } from '@/export/renderFrame'
import { language } from '@/app/i18n'

export type WorkTools = {
  transport: ReturnType<typeof useTransport>
  display: Record<'annotated' | 'ribbon' | 'strips', Ref<boolean>>
  player: (action: Args) => void
  offer: (name: string, valid: () => boolean) => void
}

/**
 * Read transport progress.
 * @param t - Active transport.
 * @returns Position, duration and playback flag.
 */
export function playerState(t: WorkTools['transport']) {
  return { position: t.time.value, playing: t.playing.value, length: t.total.value }
}

/**
 * Summarize project timing, layers and display settings.
 * @param board - Current storyboard.
 * @param tools - Workspace and playback controls.
 * @returns The inspection response.
 */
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

/**
 * Suggest new markers without duplicating existing ones.
 * @param board - Current storyboard.
 * @param t - Active transport.
 * @param q - Validated request fields.
 * @returns Tempo and marker proposals.
 */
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

/**
 * Find a scene or reject a missing target.
 * @param b - Storyboard being inspected.
 * @param id - Stable scene identifier.
 * @returns The matching scene.
 */
export function scene(b: Board, id: unknown) {
  const s = b.scenes.find((s) => s.id === id)
  check(s, 'not_found')
  return s
}

/**
 * Render the composed scene at a stable ID.
 * @param b - Storyboard being inspected.
 * @param id - Stable scene identifier.
 * @param annotated - Whether to include direction marks.
 * @returns A promise resolving to the rendered canvas.
 */
export async function render(b: Board, id: unknown, annotated = false) {
  const index = b.scenes.indexOf(scene(b, id))
  return renderComposition(compose(b.scenes).frames[index], b.scenes, annotated)
}

/**
 * Capture a scene with optional pending edits.
 * @param b - Storyboard being inspected.
 * @param q - Validated request fields.
 * @param draft - Unsaved drawing state.
 * @returns A promise resolving to image data and dimensions.
 */
export async function composition(b: Board, q: Args, draft?: import('@/sharing/sharedDraft').Draft) {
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
