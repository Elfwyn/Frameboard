import manuscript from './handbook.json?raw'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { contextualHelp, helpTopic } from './help'
import type { Bindings } from './bindings'
/**
 * Build the offline handbook index and navigation history.
 * @param dependencies - Callback for opening the handbook dialog.
 * @returns Search results, current page and reader actions.
 */
export function useBookReader(dependencies: Bindings) {
  const { emit } = dependencies
  type Paragraph = [title: string, body: string]
  type Strip = [label: string, parts: [number, number, string, number][]]
  type Block =
    | ['steps', number, Paragraph[]]
    | ['wide', string, string]
    | ['rows' | 'cross', ...Paragraph[]]
    | ['register', [string, string[]][], [string, string[]][]]
    | ['figure', string[], string, [number, number, number, number][]]
    | ['aside', string, Paragraph[]]
    | ['scheme', string, Strip[], [number, string][]]
  type Page = {
    key: string
    title: string
    chapter: string
    page: number
    intro: string
    blocks: Block[]
    tip: [string, string, string | null]
  }
  const pages: Page[] = JSON.parse(manuscript)
  const chapters = [...new Set(pages.map((p) => p.chapter))].map((title) => ({
    title,
    topics: pages.filter((page) => page.chapter === title),
  }))
  const byId = new Map(pages.map((p) => [p.key, p]))
  const palette = ['#295eb8', '#116649', '#b6372e', '#435671', '#795081']
  const book = ref<HTMLDialogElement>()
  const body = ref<HTMLElement>()
  const input = ref<HTMLInputElement>()
  const query = ref('')
  const current = computed(() => byId.get(helpTopic.value))
  const chapter = computed(() => chapters.find((c) => c.title === current.value?.chapter))
  const history = ref<string[]>([])
  /**
   * Normalize German search terms.
   * @param value - Candidate value.
   * @returns Case-folded text with normalized separators.
   */
  const words = (value: string) =>
    value.toLocaleLowerCase('de').replaceAll('ß', 'ss').replace(/[-–]+/g, ' ')
  // The index points to the relevant articles, including terms absent from their titles.
  const keywords = new Map<string, string[]>([
    ['neues projekt', ['start', 'firstSteps']],
    ['zeichnen oder bild laden', ['crop']],
    ['bild einfügen', ['firstPictures', 'crop']],
    ['musik laden', ['music']],
    ['musikspur laden', ['music']],
    ['speichern unter', ['save']],
    ['vorschau als mp4', ['share', 'preview']],
    ['mp4 exportieren', ['share']],
    ['film exportieren', ['share', 'clips']],
    ['video exportieren', ['share', 'clips']],
    ['einstellungen', ['lanPort']],
    ['port', ['lanPort']],
    ['tcp', ['lanPort']],
    ['37357', ['lanPort']],
    ['netzwerkzeitüberschreitung', ['lanTimeout']],
    ['wlan', ['lanTimeout', 'lan']],
    ['konflikt', ['draftSync']],
    ['stift', ['tablet']],
    ['tutorial', ['firstSteps', 'cutExercise', 'cameraExercise']],
  ])
  for (const block of byId.get('index')!.blocks) {
    if (block[0] !== 'register') continue
    for (const [label, targets] of [...block[1], ...block[2]]) keywords.set(words(label), targets)
  }
  const search = pages.map((p) => ({
    page: p,
    title: words(p.title),
    text: words(
      [
        p.title,
        p.chapter,
        p.intro,
        ...p.blocks.flatMap((b) => {
          if (b[0] === 'register') return []
          if (b[0] === 'cross') return b.slice(1).map((row) => row[0])
          if (b[0] === 'figure') return [b[2]]
          if (b[0] === 'aside') return b[2].flat()
          return b
            .slice(1)
            .flat(Infinity)
            .filter((v) => typeof v === 'string')
        }),
        p.tip[0],
        p.tip[1],
      ].join(' '),
    ),
  }))
  const results = computed(() => {
    const term = words(query.value.trim())
    if (/^\d+$/.test(term) && !keywords.has(term)) return pages.filter((p) => p.page === Number(term))
    const terms = term.split(/\s+/)
    const direct = keywords.get(term) ?? []
    /**
     * Check that every requested word occurs.
     * @param text - Indexed text.
     * @returns Whether the text matches.
     */
    const matches = (text: string) => terms.every((t) => text.includes(t))
    const ranked = search.filter((entry) => matches(entry.text) || direct.includes(entry.page.key))
    /**
     * Rank keyword, chapter and title matches.
     * @param input - Indexed page and normalized title ({ page, title }).
     * @returns A numeric relevance score.
     */
    function score({ page, title }: (typeof search)[number]) {
      const at = direct.indexOf(page.key)
      if (at >= 0) return 100 - at
      if (term === words(page.chapter)) return 3
      return matches(title) ? 2 : 1
    }
    return ranked.sort((a, b) => score(b) - score(a)).map((entry) => entry.page)
  })
  watch(query, () => body.value?.scrollTo(0, 0))
  /**
   * Open a handbook topic.
   * @param key - Target topic key.
   * @param remember - Whether to remember the previous topic.
   * @returns Nothing.
   */
  function go(key?: string, remember = true) {
    if (!key) return
    if (remember && key !== helpTopic.value) history.value.push(helpTopic.value)
    query.value = ''
    helpTopic.value = key
    nextTick(() => {
      body.value?.scrollTo(0, 0)
      body.value?.focus({ preventScroll: true })
    })
  }
  /**
   * Return to the previous handbook topic.
   * @returns Nothing.
   */
  function back() {
    go(history.value.pop(), false)
  }
  /**
   * Navigate by page offset.
   * @param delta - Signed offset.
   * @returns Nothing.
   */
  function turn(delta: number) {
    const next = (current.value?.page ?? 2) + delta
    go(next === 2 ? 'contents' : pages[next - 3]?.key)
  }
  /**
   * Dismiss the handbook and clear search state.
   * @returns Nothing.
   */
  function close() {
    book.value?.close()
    helpTopic.value = ''
    history.value = []
    query.value = ''
  }
  watch(helpTopic, async (topic, previous) => {
    if (!topic || previous) return
    emit('open')
    await nextTick()
    if (!helpTopic.value) return
    book.value?.showModal()
    body.value?.focus({ preventScroll: true })
  })
  // Capture before the editor, player and video scrubber. None of their shortcuts
  // should run when the corresponding tool is underneath the open handbook.
  /**
   * Handle contextual help and reader navigation shortcuts.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    const f1 = !e.ctrlKey && !e.metaKey && (e.key === 'F1' || e.code === 'F1')
    if (!helpTopic.value && !f1) return
    e.stopImmediatePropagation()
    if (f1 || e.key === 'Escape') {
      e.preventDefault()
      if (!e.repeat) {
        if (!helpTopic.value) helpTopic.value = contextualHelp()
        else close()
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault()
      input.value?.select()
    } else if (e.target === input.value) {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        go(results.value[0]?.key)
      }
    } else if (!(e.target instanceof HTMLSelectElement) && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      turn(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  /**
   * Keep handbook interactions from reaching workspace tools.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function isolate(e: Event) {
    if (helpTopic.value) e.stopImmediatePropagation()
  }
  onMounted(() => {
    window.addEventListener('keydown', key, true)
    window.addEventListener('paste', isolate, true)
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', key, true)
    window.removeEventListener('paste', isolate, true)
  })
  return {
    close,
    go,
    history,
    back,
    query,
    current,
    turn,
    pages,
    results,
    byId,
    chapters,
    chapter,
    palette,
    book,
    input,
    body,
  }
}
