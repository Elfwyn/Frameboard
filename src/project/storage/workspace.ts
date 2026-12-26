import { tr, errorText } from '@/app/i18n'
import { ref, computed, watch, onMounted, onUnmounted, type Ref } from 'vue'
import { call } from './files'
import { parse } from '../parse'
import { loadImages } from './images'
import { type Board, clone } from '../model'
import { Notify } from 'quasar'
import { updateCurrent } from '../boardActions'

/**
 * Manage file synchronization, conflict detection and history.
 * @param busy - Whether local editing blocks refresh.
 * @returns Reactive workspace state and commands.
 */
export function useWorkspace(busy: Ref<boolean>) {
  const board = ref<Board>({ title: '', offset: 0, scenes: [] })
  const ready = ref(false),
    error = ref(''),
    saving = ref(false),
    conflict = ref(false)
  const past = ref<Board[]>([]),
    future = ref<Board[]>([])
  let original = '',
    known = JSON.stringify(board.value),
    historyKey = '',
    writing = false,
    reading: Promise<void> | undefined
  const dirty = computed(() => saving.value || conflict.value)
  /**
   * Record the board before a change and group related edits.
   * @param key - Optional grouping key.
   * @returns Nothing.
   */
  function checkpoint(key = '') {
    if (!key || key !== historyKey) {
      past.value.push(clone(board.value))
      if (past.value.length > 60) past.value.shift()
    }
    historyKey = key
    future.value = []
  }
  /**
   * Restore the next matching history snapshot.
   * @param redo - True to redo instead of undo.
   * @param sameProject - Whether to preserve the board identity.
   * @returns Nothing.
   */
  function undo(redo = false, sameProject = false) {
    const stack = redo ? future : past
    if (!stack.value.length) return
    ;(redo ? past : future).value.push(clone(board.value))
    historyKey = ''
    const previous = stack.value.pop()!
    if (sameProject) updateCurrent(board.value, previous)
    else board.value = previous
  }
  /**
   * Write pending changes against the last known disk version.
   * @returns A promise that resolves on completion.
   */
  async function save() {
    if (writing || !ready.value || conflict.value) return
    writing = true
    try {
      while (known !== JSON.stringify(board.value)) {
        const snapshot = JSON.stringify(board.value)
        const contents = JSON.stringify(board.value, null, 2) + '\n'
        parse(contents)
        await call('save_board', { previous: original, contents })
        original = contents
        known = snapshot
      }
      saving.value = false
      error.value = ''
    } catch (e) {
      if (errorText(e).includes('CONFLICT')) conflict.value = true
      else error.value = tr('saveFailed') + ' ' + errorText(e)
    } finally {
      writing = false
    }
  }
  watch(
    board,
    () => {
      if (!ready.value || known === JSON.stringify(board.value)) return
      saving.value = true
      void save()
    },
    { deep: true },
  )
  /**
   * Serialize background checks for external edits.
   * @param force - Whether to bypass the normal refresh checks.
   * @returns A promise that resolves on completion.
   */
  async function refresh(force = false) {
    if (reading || writing || (!force && (busy.value || dirty.value))) return
    reading = reload(force)
    try {
      await reading
    } finally {
      reading = undefined
    }
  }
  /**
   * Load the latest board if it can safely replace local state.
   * @param force - Whether to bypass the normal refresh checks.
   * @returns A promise that resolves on completion.
   */
  async function reload(force: boolean) {
    try {
      const data = await call('read_board')
      if (data === original && !force) {
        error.value = ''
        return
      }
      const updated = parse(data)
      await loadImages(updated)
      if (!force && (busy.value || dirty.value || writing || JSON.stringify(board.value) !== known))
        return
      if (ready.value) {
        checkpoint()
        Notify.create({ message: tr('updated'), icon: 'sync', timeout: 1600 })
      }
      original = data
      known = JSON.stringify(updated)
      board.value = updated
      ready.value = true
      conflict.value = false
      saving.value = false
      error.value = ''
    } catch (e) {
      error.value = tr('loadFailed') + ' ' + errorText(e)
    }
  }
  /**
   * Resolve a conflict by retaining local changes.
   * @returns A promise that resolves on completion.
   */
  async function keepLocal() {
    try {
      const disk = await call('read_board')
      const external = parse(disk)
      await loadImages(external)
      past.value.push(external)
      original = disk
      known = JSON.stringify(external)
      conflict.value = false
      await save()
    } catch (e) {
      error.value = errorText(e)
    }
  }
  /**
   * Recheck the disk version without changing the saved baseline.
   * @returns A promise resolving to whether a write can proceed safely.
   */
  async function diskCurrent() {
    // A background poll in progress is not evidence that the file changed.
    // Wait for it, then compare again. Never retry a write or adopt a new
    // baseline here. The API also rechecks the grant and revision afterwards.
    const expected = original
    for (let attempt = 0; attempt < 2; attempt++) {
      if (reading) await reading
      if (original !== expected || writing || dirty.value || !ready.value || error.value) return false
      try {
        if ((await call('read_board')) !== expected) return false
      } catch {
        return false
      }
      if (!reading) return original === expected && !writing && !dirty.value && !error.value
    }
    return false
  }
  /**
   * Wait for an outstanding save or timeout.
   * @returns A promise resolving to whether the workspace is successfully saved.
   */
  async function saved() {
    if (saving.value && !conflict.value && !error.value) {
      await new Promise<void>((resolve) => {
        /**
         * Stop waiting for the current save and release its watcher.
         * @returns Nothing.
         */
        const finish = () => {
          clearTimeout(timer)
          unwatch()
          resolve()
        }
        const unwatch = watch([saving, conflict, error], finish)
        const timer = setTimeout(finish, 3000)
      })
    }
    return !saving.value && !conflict.value && !error.value
  }
  /**
   * Prompt before leaving with unsaved edits.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function protect(e: BeforeUnloadEvent) {
    if (dirty.value) {
      e.preventDefault()
      e.returnValue = true
    }
  }
  let timer: number
  onMounted(() => {
    void refresh()
    timer = window.setInterval(() => void refresh(), 1200)
    window.addEventListener('beforeunload', protect)
  })
  onUnmounted(() => {
    clearInterval(timer)
    window.removeEventListener('beforeunload', protect)
  })
  return {
    board,
    ready,
    checkpoint,
    undo,
    past,
    future,
    /**
     * End the current group of history changes.
     * @returns The cleared history key.
     */
    historyEnd: () => (historyKey = ''),
    saving,
    conflict,
    error,
    refresh,
    save,
    keepLocal,
    diskCurrent,
    saved,
  }
}
