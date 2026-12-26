import type { InjectionKey, Ref } from 'vue'
import type Editor from '@/editor/Editor.vue'
import type { Clip } from '@/media/video/library'
import type { FrameIndex } from '@/media/video/credits'
import type { Board, Scene } from '@/project/model'
import type { WorkTools } from './handlers/inspection'
import type { Args } from './handlers/edits'
import type { SharedVideo } from './handlers/media'

export type Message = { id: string; expires: number; request: Args }
export type Access = '' | 'read' | 'write'
export const control: InjectionKey<{
  shareVideo: (clip: Clip, source: FrameIndex) => Promise<void>
  sharedTitle: Ref<string>
  videoKey: Ref<string>
  mode: Ref<Access>
  switching: Ref<boolean>
  error: Ref<'' | 'apiError' | 'apiStopError'>
  change: (next: Access) => Promise<void>
}> = Symbol('localApi')

export type Workspace = {
  board: Ref<Board>
  selected: () => string | undefined
  editor: () => InstanceType<typeof Editor> | undefined
  previewing: () => boolean
  blocked: (playback?: boolean) => boolean
  tools: WorkTools
  diskCurrent: () => Promise<boolean>
  saved: () => Promise<boolean>
  choose: (id: string) => void
  open: (scene: Scene) => void
  preview: (index: number) => void
  close: () => void
  discard: () => void
  checkpoint: () => void
  undo: (redo: boolean) => void
  publish: () => void
}

export type ApiSession = {
  mode: Ref<Access>
  shared?: SharedVideo
  session: number
  revision: string
  own: boolean
  ownedDraft: boolean
  past: number
  future: number
}
