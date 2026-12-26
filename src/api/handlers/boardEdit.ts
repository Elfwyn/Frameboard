import { type Board, type Concept, clone } from '@/project/model'
import { parse } from '@/project/parse'
import { addImage } from '@/project/storage/images'
import { type Args, check, Rejected } from './edits'
import { isLayer } from '@/project/layers/effects'
import { timeline } from '@/project/timeline/time'
import { compose, resizeStrip } from '@/project/timeline/spans'
import { panelRows, saveOrder } from '@/project/layers/layerOrder'
import { generateScenes, splitScenes, alignCuts, sortedMarkers, ticks } from '@/project/timeline/rhythm'
import { uuid } from '@/project/identity'
import { duplicateScene, removeScene, removeCard } from '@/project/boardActions'
import { type WorkTools, scene, render } from './inspection'

/**
 * Stage a project operation on a private copy.
 * @param original - Original storyboard.
 * @param q - Validated request fields.
 * @param tools - Workspace and playback controls.
 * @param verify - Callback that rechecks access and the disk revision.
 * @returns A promise resolving to the revised board and affected identifiers.
 */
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
