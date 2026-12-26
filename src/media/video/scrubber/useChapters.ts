import { computed, ref, type Ref } from 'vue'
import { tr } from '@/app/i18n'
import { timecode } from '../decode'
import { type FrameIndex } from '../credits'
/**
 * Build chapter labels and navigation commands.
 * @param source - Indexed video.
 * @param current - Selected frame.
 * @param move - Frame selection callback.
 * @returns Chapter labels and navigation commands.
 */
export function useChapters(
  source: Ref<FrameIndex>,
  current: Ref<number>,
  move: (index: number) => void,
) {
  const chapters = computed(() => source.value.chapters)
  const activeChapter = computed(() => chapters.value.findLastIndex((c) => c.frame <= current.value))
  /**
   * Format the chapter label.
   * @param i - Chapter index.
   * @returns The chapter number and optional title.
   */
  function chapterName(i: number) {
    const label = tr('chapterN', { n: String(i + 1) })
    const name = chapters.value[i].name
    return name ? label + ' · ' + name : label
  }
  /**
   * Seek to a chapter boundary.
   * @param i - Chapter index.
   * @returns Nothing.
   */
  function jumpChapter(i: number) {
    const c = chapters.value[i]
    if (c) move(c.frame)
  }
  const chapterSelect = ref<{ blur: () => void }>()
  // Keep the open list inside the webview so the system theme cannot override its contrast.
  const chapterOptions = computed(() =>
    chapters.value.map((ch, i) => ({
      value: i,
      label: chapterName(i) + ' · ' + timecode(ch.us).slice(0, -4),
    })),
  )
  return { chapters, activeChapter, chapterName, chapterSelect, chapterOptions, jumpChapter }
}
