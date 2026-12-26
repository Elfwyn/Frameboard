import { uuid } from './identity'
import { type ImageLook } from '@/media/images/imageLook'
import { type ImageFilter } from '@/media/images/filters'
import { type Crop } from '@/media/images/crop'
import { type Cue, type Layer, type LayerType } from './layers/effects'
import { type Column } from './columns'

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

/**
 * Initialize a blank scene with a new identity.
 * @returns The editable scene.
 */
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

/**
 * Format an index for display.
 * @param i - Zero-based scene index.
 * @returns A padded one-based number.
 */
export const number = (i: number) => String(i + 1).padStart(2, '0')

/**
 * Deep-copy serializable project data.
 * @param value - Candidate value.
 * @returns An independent copy.
 */
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
