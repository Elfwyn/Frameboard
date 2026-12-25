import { createApp, h } from 'vue'
import Overlay from './Overlay.vue'
import LayerStack from './LayerStack.vue'
import { cropRect, type Crop } from './crop'
import { sceneImage, type Scene } from './model'

// Compose from a snapshot so an export never depends on which guides or rows
// happen to be visible while the image is being encoded.
export async function renderComposition(scene: Scene, scenes: Scene[], annotated: boolean) {
  const holder = document.createElement('div')
  const app = createApp({
    render: () =>
      h(Overlay, { marks: scene.marks }, { default: () => h(LayerStack, { scene, scenes }) }),
  })
  app.mount(holder)
  try {
    return await renderFrame(scene, holder.querySelector('svg')!, annotated)
  } finally {
    app.unmount()
  }
}

// Render the same SVG used on the page, including its clip paths and embedded images.
export async function renderFrame(scene: Scene, frame: SVGSVGElement, annotated: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 900
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1600, 900)
  async function draw(src: string, crop?: Crop) {
    const img = new Image()
    img.src = src
    await img.decode()
    if (crop) {
      const r = cropRect(crop, canvas.width, canvas.height)
      ctx.drawImage(img, r.x, r.y, r.width, r.height)
      return
    }
    const k = Math.min(canvas.width / img.width, canvas.height / img.height)
    const w = img.width * k,
      h = img.height * k
    ctx.drawImage(img, (1600 - w) / 2, (900 - h) / 2, w, h)
  }
  if (scene.image) {
    ctx.save()
    if (scene.look) {
      const look = scene.look
      ctx.globalAlpha = look.opacity ?? 1
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(((look.rotation || 0) * Math.PI) / 180)
      ctx.scale(look.mirrorX ? -1 : 1, look.mirrorY ? -1 : 1)
      ctx.translate(-canvas.width / 2, -canvas.height / 2)
    }
    await draw(sceneImage(scene), scene.crop)
    ctx.restore()
  }
  if (scene.marks.length) {
    const svg = frame.cloneNode(true) as SVGSVGElement
    if (!annotated)
      svg.querySelectorAll('[data-mark]:not([data-kind="pen"])').forEach((el) => el.remove())
    svg.setAttribute('width', '1600')
    svg.setAttribute('height', '900')
    await draw(
      'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(svg)),
    )
  }
  return canvas
}
