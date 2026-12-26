import { type Board, type Scene } from '@/project/model'
import { notes } from '../contract/schema/fields'

/**
 * Serialize a scene without exposing local paths.
 * @param s - Scene to describe.
 * @param board - Current storyboard.
 * @returns Public scene and mark data.
 */
export function describe(s: Scene, board: Board) {
  /**
   * Resolve an image to its gallery entry.
   * @param image - Image asset name.
   * @returns The entry ID if present.
   */
  const galleryId = (image?: string) => board.gallery?.find((g) => g.image === image)?.id
  return {
    id: s.id,
    ...Object.fromEntries(notes.map((k) => [k, s[k]])),
    duration: s.duration,
    transition: s.transition,
    transitionDuration: s.transitionDuration,
    camera: s.camera,
    cameraCue: s.cameraCue,
    crop: s.crop,
    filter: s.filter,
    look: s.look,
    videoOffset: s.videoOffset,
    galleryId: galleryId(s.image),
    hasImage: !!s.image,
    marks: s.marks.map(({ id, type, a, b, color, width, text, points, rings, layer }) => ({
      id,
      type,
      a,
      b,
      color,
      width,
      text,
      points,
      rings,
      layer: layer && {
        name: layer.name,
        sourceId: layer.source,
        from: layer.from,
        to: layer.to,
        curve: layer.curve,
        reverse: layer.reverse,
        magnification: layer.magnification,
        entry: layer.entry,
        mirrorX: layer.mirrorX,
        mirrorY: layer.mirrorY,
        travel: layer.travel,
        follow: layer.follow,
        round: layer.round,
        flip: layer.flip,
        framing: layer.framing,
        behind: layer.behind,
        fillBox: layer.fillBox,
        placement: layer.placement,
        hidden: layer.hidden,
        locked: layer.locked,
        through: layer.through,
        opacity: layer.opacity,
        rotation: layer.rotation,
        galleryId: galleryId(layer.image),
      },
    })),
  }
}
