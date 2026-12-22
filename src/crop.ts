import { clamp } from './motion'

// Image bounds relative to the 16:9 frame. The frame must always be fully covered.
export type Crop = { x: number; y: number; w: number; h: number }
export function validCrop(c: Crop) {
  return (
    !!c &&
    [c.x, c.y, c.w, c.h].every(Number.isFinite) &&
    c.w >= 1 &&
    c.h >= 1 &&
    c.w <= 1e6 &&
    c.h <= 1e6 &&
    c.x <= 0 &&
    c.y <= 0 &&
    c.x >= 1 - c.w &&
    c.y >= 1 - c.h
  )
}

export function fillFrame(img: HTMLImageElement): Crop {
  const ratio = (img.naturalWidth * 9) / (img.naturalHeight * 16)
  const w = Math.max(1, ratio)
  const h = Math.max(1, 1 / ratio)
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
}

export function shiftCrop(c: Crop, dx: number, dy: number): Crop {
  return { ...c, x: clamp(c.x + dx, 1 - c.w, 0), y: clamp(c.y + dy, 1 - c.h, 0) }
}

export function zoomCrop(c: Crop, event: WheelEvent, box: DOMRect): Crop {
  const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.height : 1
  const factor = Math.exp(-event.deltaY * step * 0.0018)
  const scale = Math.min(c.w, c.h)
  const ratio = clamp(scale * factor, 1, 10) / scale
  const x = (event.clientX - box.left) / box.width
  const y = (event.clientY - box.top) / box.height
  const w = Math.max(1, c.w * ratio)
  const h = Math.max(1, c.h * ratio)
  return shiftCrop({ ...c, w, h }, (x - c.x) * (1 - ratio), (y - c.y) * (1 - ratio))
}

export function cropStyle(c?: Crop) {
  if (!c) return
  return {
    position: 'absolute' as const,
    left: c.x * 100 + '%',
    top: c.y * 100 + '%',
    width: c.w * 100 + '%',
    height: c.h * 100 + '%',
    objectFit: 'fill' as const,
  }
}
export function cropRect(c?: Crop, width = 1280, height = 720) {
  return c
    ? { x: c.x * width, y: c.y * height, width: c.w * width, height: c.h * height }
    : { x: 0, y: 0, width, height }
}
