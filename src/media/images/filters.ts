export const filters = ['originalImage', 'grayscale', 'sketch'] as const
export type ImageFilter = (typeof filters)[number]

// A small Gaussian blur suppresses video noise before the Sobel gradient.
// Keep only local maxima across each edge so broad gradients become fine lines.
/**
 * Transform luminance samples into sketch edges in place.
 * @param luma - Pixel luminance buffer.
 * @param w - Width in pixels.
 * @param h - Height in pixels.
 * @returns Nothing.
 */
function sketch(luma: Uint8ClampedArray, w: number, h: number) {
  const temp = luma.slice()
  for (let i = 1; i < luma.length - 1; i++) {
    if (i % w && (i + 1) % w) temp[i] = (luma[i - 1] + 2 * luma[i] + luma[i + 1]) / 4
  }
  for (let i = w; i < luma.length - w; i++) {
    luma[i] = (temp[i - w] + 2 * temp[i] + temp[i + w]) / 4
  }
  const strength = new Uint16Array(luma.length)
  const direction = new Int32Array(luma.length)
  for (let y = 1; y < h - 1; y++) {
    for (let i = y * w + 1; i < (y + 1) * w - 1; i++) {
      const a = luma[i + w + 1] - luma[i - w - 1]
      const b = luma[i - w + 1] - luma[i + w - 1]
      const dx = a + b + 2 * (luma[i + 1] - luma[i - 1])
      const dy = a - b + 2 * (luma[i + w] - luma[i - w])
      strength[i] = Math.sqrt(dx * dx + dy * dy)
      direction[i] =
        Math.abs(dx) > 2.414 * Math.abs(dy)
          ? 1
          : Math.abs(dy) > 2.414 * Math.abs(dx)
            ? w
            : dx * dy > 0
              ? w + 1
              : w - 1
    }
  }
  luma.fill(255)
  for (let i = 0; i < strength.length; i++) {
    const n = strength[i],
      d = direction[i]
    if (n > 24 && n >= strength[i - d] && n > strength[i + d])
      luma[i] = Math.max(24, 255 - (n - 24) * 2.1)
  }
}

/**
 * Render a filtered copy of a source image.
 * @param src - Source URL.
 * @param filter - Image effect to apply.
 * @returns A promise resolving to the processed data URL.
 */
export async function filterImage(src: string, filter: ImageFilter) {
  const img = new Image()
  img.src = src
  await img.decode()
  const canvas = document.createElement('canvas')
  const k = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight))
  const w = (canvas.width = Math.max(1, Math.round(img.naturalWidth * k)))
  const h = (canvas.height = Math.max(1, Math.round(img.naturalHeight * k)))
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h)
  const data = pixels.data
  const luma = new Uint8ClampedArray(w * h)
  for (let i = 0, j = 0; i < luma.length; i++, j += 4) {
    const gray = 0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]
    luma[i] = filter === 'sketch' ? 255 - ((255 - gray) * data[j + 3]) / 255 : gray
  }
  if (filter === 'sketch') sketch(luma, w, h)
  for (let i = 0, j = 0; i < luma.length; i++, j += 4) {
    data[j] = data[j + 1] = data[j + 2] = luma[i]
  }
  ctx.putImageData(pixels, 0, 0)
  return canvas.toDataURL()
}
