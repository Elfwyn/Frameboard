import { computed, ref, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { type Concept } from '@/project/model'
import { tr, errorText } from '@/app/i18n'
import { useQuasar } from 'quasar'
import {
  chooseFolder,
  chooseTitle,
  closeFolder,
  type Library,
  type Title,
  chooseClip,
  closeClip,
  type Clip,
} from '../video/library'
import { desktop } from '../video/decode'
import type { Bindings } from './bindings'
/**
 * Connect image import, video browsing and gallery navigation.
 * @param dependencies - Gallery entries, scene context and selection callbacks.
 * @returns Selection state and gallery commands.
 */
export function useGalleryBrowser(dependencies: Bindings) {
  const { props, emit } = dependencies
  const input = ref<HTMLInputElement>()
  const videoInput = ref<HTMLInputElement>()
  const clip = ref<Clip>()
  const browserFolder = ref<HTMLInputElement>()
  const library = shallowRef<Library>()
  const selected = ref('')
  const search = ref('')
  /**
   * Start the platform-specific video folder picker.
   * @returns Nothing.
   */
  function pickFolder() {
    if (props.busy || picking.value) return
    target.value = undefined
    if (desktop) void openFolder()
    else browserFolder.value?.click()
  }
  /**
   * Scan the approved directory and show its titles.
   * @param files - Selected files.
   * @returns A promise that resolves on completion.
   */
  async function openFolder(files?: FileList | null) {
    if (!desktop && !files?.length) return
    picking.value = true
    emit('video', true)
    try {
      library.value = await chooseFolder(files ?? undefined)
      selected.value = ''
      search.value = ''
      if (library.value?.titles.length === 1) await selectTitle(library.value.titles[0])
    } catch (e) {
      $q.notify({ type: 'negative', message: errorText(e) })
    } finally {
      if (browserFolder.value) browserFolder.value.value = ''
      picking.value = false
      if (!library.value) emit('video', false)
    }
  }
  /**
   * Open a library title for frame selection.
   * @param title - Selected video title.
   * @returns A promise that resolves on completion.
   */
  async function selectTitle(title: Title) {
    if (!library.value) return
    picking.value = true
    try {
      clip.value = await chooseTitle(library.value, title)
      selected.value = title.relative
    } catch (e) {
      $q.notify({ type: 'negative', message: errorText(e) })
    } finally {
      picking.value = false
    }
  }
  const picking = ref(false)
  const target = ref<Concept['video']>()
  const $q = useQuasar()
  /**
   * Select the requested gallery source.
   * @param item - Gallery entry.
   * @returns Nothing.
   */
  function pick(item?: Concept) {
    if (props.busy || picking.value || clip.value) return
    target.value = item?.video
    if (desktop) void openVideo()
    else videoInput.value?.click()
  }
  /**
   * Load a chosen video into the scrubber.
   * @param file - Selected file.
   * @returns A promise that resolves on completion.
   */
  async function openVideo(file?: File) {
    if (!desktop && !file) return
    if (videoInput.value) videoInput.value.value = ''
    picking.value = true
    emit('video', true)
    try {
      const source = await chooseClip(file)
      if (!source) return
      if (target.value && (source.file !== target.value.file || source.bytes !== target.value.bytes)) {
        await closeClip(source.token)
        throw Error(tr('wrongClip', { name: target.value.file }))
      }
      clip.value = source
    } catch (e) {
      $q.notify({ type: 'negative', message: errorText(e) })
    } finally {
      picking.value = false
      if (!clip.value) emit('video', false)
    }
  }
  /**
   * Close the scrubber and update gallery state.
   * @returns Nothing.
   */
  function closeVideo() {
    clip.value = undefined
    if (library.value) closeFolder(library.value)
    library.value = undefined
    emit('video', false)
  }
  const chosenId = ref('')
  const chosen = computed(() => props.items.find((c) => c.id === chosenId.value) ?? props.items[0])
  const current = ref('')
  const index = computed(() => props.items.findIndex((c) => c.id === current.value))
  const open = computed(() => props.items[index.value])
  const hovering = ref(false)
  /**
   * Pass selected files to the image importer.
   * @param files - Selected files.
   * @returns Nothing.
   */
  function load(files?: FileList | null) {
    if (files?.length && !props.busy) emit('import', Array.from(files))
    if (input.value) input.value.value = ''
  }
  /**
   * Import files dropped into the gallery.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function drop(e: DragEvent) {
    hovering.value = false
    load(e.dataTransfer?.files)
  }
  /**
   * Import artwork from the clipboard.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function paste(e: ClipboardEvent) {
    if (e.clipboardData?.files.length && !open.value && !clip.value && !library.value)
      load(e.clipboardData.files)
  }
  /**
   * Advance the enlarged image selection.
   * @param n - Signed card offset.
   * @returns Nothing.
   */
  function step(n: number) {
    current.value = props.items[(index.value + n + props.items.length) % props.items.length].id
  }
  /**
   * Route lightbox navigation and dismissal keys.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function key(e: KeyboardEvent) {
    if (!open.value) return
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  }
  watch(open, (item) => {
    if (!item) current.value = ''
  })
  onMounted(() => {
    window.addEventListener('keydown', key)
    window.addEventListener('paste', paste)
  })
  onUnmounted(() => {
    if (library.value) closeFolder(library.value)
    window.removeEventListener('keydown', key)
    window.removeEventListener('paste', paste)
  })
  return {
    openVideo,
    videoInput,
    openFolder,
    browserFolder,
    library,
    clip,
    selected,
    search,
    picking,
    selectTitle,
    closeVideo,
    target,
    hovering,
    drop,
    load,
    input,
    chosen,
    chosenId,
    current,
    pick,
    pickFolder,
    open,
    index,
    step,
  }
}
