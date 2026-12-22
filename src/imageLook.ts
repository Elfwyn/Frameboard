import { cropStyle, type Crop } from './crop'

export type ImageLook = {
  opacity?: number
  rotation?: number
  mirrorX?: boolean
  mirrorY?: boolean
}
export function validLook(look: ImageLook) {
  return (
    !!look &&
    typeof look === 'object' &&
    !Array.isArray(look) &&
    (look.opacity === undefined ||
      (Number.isFinite(look.opacity) && look.opacity >= 0 && look.opacity <= 1)) &&
    (look.rotation === undefined ||
      (Number.isFinite(look.rotation) && Math.abs(look.rotation) <= 180)) &&
    [look.mirrorX, look.mirrorY].every((value) => value === undefined || typeof value === 'boolean')
  )
}
export function svgLook(look?: ImageLook, x = 640, y = 360) {
  if (!look || !(look.rotation || look.mirrorX || look.mirrorY)) return
  return `translate(${x} ${y}) rotate(${look.rotation || 0}) scale(${look.mirrorX ? -1 : 1} ${look.mirrorY ? -1 : 1}) translate(${-x} ${-y})`
}
export function imageStyle(scene: { crop?: Crop; look?: ImageLook }) {
  const { crop, look } = scene
  if (!look) return cropStyle(crop)
  return {
    ...cropStyle(crop),
    opacity: look.opacity,
    transformOrigin: crop
      ? `${(100 * (0.5 - crop.x)) / crop.w}% ${(100 * (0.5 - crop.y)) / crop.h}%`
      : '50% 50%',
    transform: `rotate(${look.rotation || 0}deg) scale(${look.mirrorX ? -1 : 1},${look.mirrorY ? -1 : 1})`,
  }
}
