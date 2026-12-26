import { type Board } from '@/project/model'
import { images } from '@/project/storage/images'
import { sceneImages } from '@/project/artwork'
import { call } from '@/project/storage/files'
import { timeline } from '@/project/timeline/time'

/**
 * Package a portable project with its assets and timeline.
 * @param board - Current storyboard.
 * @returns A promise resolving to the project JSON blob.
 */
export async function projectBlob(board: Board) {
  const assets = Object.fromEntries(Array.from(sceneImages(board), (name) => [name, images[name]]))
  const track = board.track
  if (track) assets[track.file] = await call('read_audio', { name: track.file })
  return new Blob([JSON.stringify({ board, timeline: timeline(board).shots, assets })], {
    type: 'application/json',
  })
}
