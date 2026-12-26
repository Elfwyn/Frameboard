import { timecode, inspect } from './decode'
import { type Clip } from './library'

// Both manual grabs and API captures use the same presentation index and credits.
export type FrameIndex = Awaited<ReturnType<typeof inspect>>

/**
 * Describe the exact captured frame for later relocation.
 * @param clip - Opened clip.
 * @param source - Presentation index.
 * @param index - Zero-based frame number.
 * @returns Frame metadata and credit information.
 */
export function frameDetails(clip: Clip, source: FrameIndex, index: number) {
  const { file, bytes, relative } = clip
  const timeUs = source.times[index]
  const chapter = source.chapters.findLastIndex((c) => c.frame <= index)
  return {
    title: file.replace(/\.[^.]*$/, '') + ' · ' + timecode(timeUs),
    video: {
      file,
      bytes,
      relative,
      frame: index + 1,
      timeUs,
      chapter: chapter < 0 ? undefined : chapter + 1,
      chapterTitle: source.chapters[chapter]?.name || undefined,
    },
  }
}
