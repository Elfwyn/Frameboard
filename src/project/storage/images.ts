import { uuid } from '../identity'
import { filterImage, type ImageFilter } from '@/media/images/filters'
import { tr } from '@/app/i18n'
import { call } from './files'
import { sceneImages } from '../artwork'
import { reactive } from 'vue'
import { type Scene, type Board } from '../model'

const filtered = reactive<Record<string, string>>({})

export const images = reactive<Record<string, string>>({})

export let mediaRoot = ''

/**
 * Select the base URL for remote assets.
 * @param root - Media endpoint.
 * @returns Nothing.
 */
export function setMediaRoot(root: string) {
  mediaRoot = root
}

/**
 * Resolve a gallery thumbnail.
 * @param name - File name.
 * @returns The remote or cached image URL.
 */
export function thumbnailUrl(name: string) {
  return mediaRoot ? mediaRoot + 'thumb/' + name : images[name]
}

/**
 * Look up the selected version of a background.
 * @param s - Scene being edited.
 * @returns The cached image URL.
 */
export function sceneImage(s: Scene) {
  return s.filter && s.filter !== 'originalImage' ? filtered[s.filter + ':' + s.image] : images[s.image]
}

/**
 * Cache a processed image if needed.
 * @param image - Image asset name.
 * @param filter - Image effect to apply.
 * @returns A promise that resolves on completion.
 */
export async function prepareFilter(image: string, filter: ImageFilter) {
  if (filter === 'originalImage') return
  const key = filter + ':' + image
  if (!filtered[key]) filtered[key] = await filterImage(images[image], filter)
}

/**
 * Populate the image and filter caches for a board.
 * @param board - Current storyboard.
 * @returns A promise that resolves on completion.
 */
export async function loadImages(board: Board) {
  for (const name of sceneImages(board)) {
    if (name && !images[name]) {
      const data = await call('read_image', { name })
      images[name] = 'data:image/' + name.split('.').pop()!.replace('jpg', 'jpeg') + ';base64,' + data
    }
  }
  for (const s of board.scenes) if (s.filter) await prepareFilter(s.image, s.filter)
}

/**
 * Store an imported image.
 * @param url - Image data URL.
 * @returns A promise resolving to the assigned asset name.
 */
export async function addImage(url: string) {
  const match = url.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/)
  if (!match) throw Error(tr('badImage'))
  const name = uuid() + '.' + match[1]
  await call('add_image', { name, data: match[2] })
  images[name] = url
  return name
}
