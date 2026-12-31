import { createApp, h, render } from 'vue'
import Overlay from '@/ui/scene/Overlay.vue'
import LayerStack from '@/ui/scene/LayerStack.vue'
import { cropRect, type Crop } from '@/media/images/crop'
import { sceneImage } from '@/project/storage/images'
import { type Scene } from '@/project/model'

// Compose from a snapshot so an export never depends on which guides or rows
// happen to be visible while the image is being encoded.
/**
 * Compose a scene offscreen for export.
 * @param scene - Target scene.
 * @param scenes - Scenes in playback order.
 * @param annotated - Whether to include direction marks.
 * @returns A promise resolving to the rendered canvas.
 */
export async function renderComposition(scene: Scene, scenes: Scene[], annotated: boolean) {
  const holder = document.createElement('div')
  const app = createApp({
    /**
     * Build the offscreen Vue render tree.
     * @returns The overlay node.
     */
    render: () =>
      h(
        Overlay,
        { marks: scene.marks },
        {
          /**
           * Populate the overlay slot.
           * @returns The layer stack node.
           */
          default: () => h(LayerStack, { scene, scenes }),
        },
      ),
  })
  app.mount(holder)
  try {
    return await renderFrame(scene, holder.querySelector('svg')!, annotated)
  } finally {
    app.unmount()
  }
}

// Render the same SVG used on the page, including its clip paths and embedded images.
/**
 * Rasterize a scene and its overlay.
 * @param scene - Target scene.
 * @param frame - SVG overlay element.
 * @param annotated - Whether to include direction marks.
 * @returns A promise resolving to the finished canvas.
 */
export async function renderFrame(scene: Scene, frame: SVGSVGElement, annotated: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 900
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1600, 900)
  /**
   * Paint an image onto the export canvas.
   * @param src - Image URL.
   * @param crop - Optional framing.
   * @returns A promise that resolves on completion.
   */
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
    await drawSvg(ctx, svg)
  }
  return canvas
}

async function drawSvg(ctx: CanvasRenderingContext2D, svg: SVGSVGElement) {
  svg.setAttribute('width', String(ctx.canvas.width))
  svg.setAttribute('height', String(ctx.canvas.height))
  const img = new Image()
  img.src =
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
  await img.decode()
  ctx.drawImage(img, 0, 0)
}

/** The player paints timed layers after the base image's camera movement. */
export async function drawLayers(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  scenes: Scene[],
  time: number,
) {
  const holder = document.createElement('div')
  render(h(Overlay, { marks: [] }, { default: () => h(LayerStack, { scene, scenes, time }) }), holder)
  try {
    await drawSvg(ctx, holder.querySelector('svg')!)
  } finally {
    render(null, holder)
  }
}
