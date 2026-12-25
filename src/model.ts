import { uuid } from './identity'
import { validLook, type ImageLook } from './imageLook'
import { filters, filterImage, type ImageFilter } from './filters'
import { validCrop, type Crop } from './crop'
import { validCue, validLayer, layerTypes, type Cue, type Layer, type LayerType } from './effects'
import { tr } from './i18n'
import { columns, defaults, type Column } from './columns'
import { audioAsset } from './audioFormats'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { reactive } from 'vue'
export type Point = [number, number]
export type Mark = {
  id?: string
  layer?: Layer
  type: LayerType | 'pen' | 'arrow' | 'zoom' | 'start' | 'note' | 'text'
  color: string
  width: number
  a: Point
  b: Point
  points?: Point[]
  rings?: Point[][]
  text?: string
}
export type Scene = {
  id: string
  image: string
  layerOrder?: (string | null)[]
  videoOffset?: number
  look?: ImageLook
  crop?: Crop
  filter?: ImageFilter
  title: string
  action: string
  direction: string
  acting: string
  mood: string
  lighting: string
  effects: string
  music: string
  lyrics: string
  shot: string
  camera: string
  sound: string
  dialogue: string
  duration: number
  cameraCue?: Cue
  transitionDuration?: number
  transition: string
  marks: Mark[]
}
export type Track = { file: string; label: string; markers?: number[] }
export type VideoSource = {
  relative?: string
  chapter?: number
  chapterTitle?: string
  file: string
  bytes: number
  frame: number
  timeUs: number
}
export type Concept = { id: string; title: string; image: string; video?: VideoSource }
export type Board = {
  videoSources?: Record<string, VideoSource>
  gallery?: Concept[]
  columns?: Column[]
  track?: Track
  title: string
  offset: number
  scenes: Scene[]
}
export const empty = (): Scene => ({
  id: uuid(),
  image: '',
  title: '',
  action: '',
  direction: '',
  acting: '',
  mood: '',
  lighting: '',
  effects: '',
  music: '',
  lyrics: '',
  shot: '',
  camera: '',
  sound: '',
  dialogue: '',
  duration: 3,
  transition: 'Schnitt',
  marks: [],
})
export const number = (i: number) => String(i + 1).padStart(2, '0')
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
export const images = reactive<Record<string, string>>({})
export let mediaRoot = ''
export function setMediaRoot(root: string) {
  mediaRoot = root
}
export function thumbnailUrl(name: string) {
  return mediaRoot ? mediaRoot + 'thumb/' + name : images[name]
}
export async function call(command: string, args: Record<string, string> = {}) {
  if (isTauri()) return invoke<string>(command, args)
  return (await browserRequest(command, args)).text()
}
export async function browserRequest(command: string, args: Record<string, string>) {
  const r = await fetch('/_frameboard', {
    method: 'POST',
    headers: { 'X-Frameboard': '1' },
    body: JSON.stringify({ command, ...args }),
  })
  if (!r.ok) throw Error(await r.text())
  return r
}
export function parse(raw: string): Board {
  const b: Board = JSON.parse(raw)
  b.offset ??= 0
  if (Array.isArray(b.scenes)) for (const scene of b.scenes) scene.lyrics ??= ''
  if (
    b.track !== undefined &&
    (!b.track ||
      typeof b.track.label !== 'string' ||
      !audioAsset(b.track.file) ||
      (b.track.markers !== undefined &&
        (!Array.isArray(b.track.markers) ||
          b.track.markers.some(
            (m, i, marks) =>
              !Number.isFinite(m) ||
              m <= 0 ||
              Math.round(m * 100) / 100 !== m ||
              (i > 0 && m <= marks[i - 1]),
          ))))
  )
    throw Error(tr('badTrack'))
  // Older boards had no saved column selection. Retain their loaded track on first open.
  if (b.columns === undefined) b.columns = b.track ? ['track', 'lyrics', ...defaults] : [...defaults]
  if (
    !Array.isArray(b.columns) ||
    new Set(b.columns).size !== b.columns.length ||
    b.columns.some((key) => !columns.includes(key))
  )
    throw Error(tr('badColumns'))
  const invalidVideo = (video?: VideoSource) =>
    video !== undefined &&
    (!video ||
      typeof video.file !== 'string' ||
      (video.relative !== undefined && typeof video.relative !== 'string') ||
      (video.chapter !== undefined && (!Number.isSafeInteger(video.chapter) || video.chapter < 1)) ||
      (video.chapterTitle !== undefined && typeof video.chapterTitle !== 'string') ||
      !Number.isSafeInteger(video.bytes) ||
      video.bytes < 0 ||
      !Number.isSafeInteger(video.frame) ||
      video.frame < 1 ||
      !Number.isSafeInteger(video.timeUs) ||
      video.timeUs < 0)
  if (
    b.videoSources !== undefined &&
    (!b.videoSources ||
      typeof b.videoSources !== 'object' ||
      Array.isArray(b.videoSources) ||
      Object.entries(b.videoSources).some(
        ([image, source]) => !/^[\w.-]+\.(png|jpe?g|webp)$/.test(image) || invalidVideo(source),
      ))
  )
    throw Error(tr('badBoard'))
  if (
    b.gallery !== undefined &&
    (!Array.isArray(b.gallery) ||
      new Set(b.gallery.map((c) => c.id)).size !== b.gallery.length ||
      b.gallery.some(
        (c) =>
          !c ||
          typeof c.id !== 'string' ||
          typeof c.title !== 'string' ||
          typeof c.image !== 'string' ||
          invalidVideo(c.video) ||
          !/^[\w.-]+\.(png|jpe?g|webp)$/.test(c.image),
      ))
  )
    throw Error(tr('badBoard'))
  const schema = empty()
  const point = (p: Point) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
  if (
    !Number.isFinite(b.offset) ||
    b.offset < 0 ||
    typeof b.title !== 'string' ||
    !Array.isArray(b.scenes) ||
    new Set(b.scenes.map((s) => s.id)).size !== b.scenes.length ||
    !b.scenes.every(
      (s) =>
        Object.keys(schema).every(
          (k) => typeof s[k as keyof Scene] === typeof schema[k as keyof Scene],
        ) &&
        s.id &&
        (!s.image || /^[\w.-]+\.(png|jpe?g|webp)$/.test(s.image)) &&
        (s.filter === undefined || (!!s.image && filters.includes(s.filter))) &&
        (s.videoOffset === undefined ||
          (Number.isFinite(s.videoOffset) && s.videoOffset >= 0 && s.videoOffset <= 86400)) &&
        (s.look === undefined || (!!s.image && validLook(s.look))) &&
        (s.crop === undefined || (!!s.image && validCrop(s.crop))) &&
        Number.isFinite(s.duration) &&
        s.duration >= 0.01 &&
        (s.cameraCue === undefined || (!!s.cameraCue && validCue(s.cameraCue))) &&
        (s.transitionDuration === undefined ||
          (Number.isFinite(s.transitionDuration) && s.transitionDuration > 0)) &&
        (s.layerOrder === undefined ||
          (Array.isArray(s.layerOrder) &&
            new Set(s.layerOrder).size === s.layerOrder.length &&
            s.layerOrder.every((id) => id === null || (typeof id === 'string' && id.length > 0)))) &&
        Array.isArray(s.marks) &&
        s.marks.every(
          (m) =>
            (layerTypes.some((type) => type === m.type)
              ? validLayer(m, point)
              : !m.layer && ['pen', 'arrow', 'zoom', 'start', 'note', 'text'].includes(m.type)) &&
            point(m.a) &&
            point(m.b) &&
            Number.isFinite(m.width) &&
            /^#[\da-f]{6}$/i.test(m.color) &&
            (m.type !== 'pen' || m.points?.every(point)) &&
            (m.type !== 'text' || typeof m.text === 'string'),
        ),
    )
  )
    throw Error(tr('badBoard'))
  // Legacy marks gain an ID in memory. Loading alone never writes the board.
  const ids = new Set<string>()
  for (const scene of b.scenes)
    for (const m of scene.marks) {
      if (!m.id || typeof m.id !== 'string' || ids.has(m.id)) m.id = uuid()
      ids.add(m.id)
    }
  return b
}
export function sceneImages(board: Board) {
  return new Set([
    ...(board.gallery || []).map((c) => c.image),
    ...board.scenes
      .flatMap((s) => [s.image, ...s.marks.map((m) => m.layer?.image || '')])
      .filter(Boolean),
  ])
}
const filtered = reactive<Record<string, string>>({})
export function sceneImage(s: Scene) {
  return s.filter && s.filter !== 'originalImage' ? filtered[s.filter + ':' + s.image] : images[s.image]
}
export async function prepareFilter(image: string, filter: ImageFilter) {
  if (filter === 'originalImage') return
  const key = filter + ':' + image
  if (!filtered[key]) filtered[key] = await filterImage(images[image], filter)
}
export function replaceBackground(s: Scene, image: string) {
  if (s.image === image) return
  delete s.videoOffset
  delete s.crop
  delete s.look
  delete s.filter
  s.image = image
}
export async function loadImages(board: Board) {
  for (const name of sceneImages(board)) {
    if (name && !images[name]) {
      const data = await call('read_image', { name })
      images[name] = 'data:image/' + name.split('.').pop()!.replace('jpg', 'jpeg') + ';base64,' + data
    }
  }
  for (const s of board.scenes) if (s.filter) await prepareFilter(s.image, s.filter)
}
export async function addImage(url: string) {
  const match = url.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/)
  if (!match) throw Error(tr('badImage'))
  const name = uuid() + '.' + match[1]
  await call('add_image', { name, data: match[2] })
  images[name] = url
  return name
}
export function dataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
export async function download(blob: Blob, name: string) {
  name = name.replace(/[^\p{L}\p{N} ._-]/gu, '_')
  if (isTauri()) return call('export_file', { name, data: (await dataUrl(blob)).split(',')[1] })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
