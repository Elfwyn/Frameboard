/**
 * Convert ordered scenes into FFmpeg chapter metadata.
 * @param scenes - Storyboard scenes with a title and duration in seconds.
 * @returns The metadata text with cumulative boundaries in milliseconds.
 */
export function chapterMetadata(scenes) {
  let start = 0
  let chapters = ';FFMETADATA1\n'
  for (const scene of scenes) {
    chapters +=
      '[CHAPTER]\nTIMEBASE=1/1000\nSTART=' +
      start +
      '\nEND=' +
      (start += scene.duration * 1000) +
      '\ntitle=' +
      scene.title +
      '\n'
  }
  return chapters
}
