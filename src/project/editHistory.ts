import { computed, shallowReactive, watch } from 'vue'

// Each editor owns its snapshots. Nothing here changes workspace undo until Apply.
/**
 * Track independent undo and redo branches.
 * @param read - Callback that captures the current state.
 * @param restore - Callback that applies a snapshot.
 * @param limit - Maximum retained snapshots.
 * @returns History actions and availability flags.
 */
export function editHistory<T>(read: () => T, restore: (snapshot: T) => void, limit = 60) {
  const past = shallowReactive<T[]>([])
  const future = shallowReactive<T[]>([])
  let restoring = false
  let slider: HTMLInputElement | undefined
  /**
   * Capture an undo point while grouping slider changes.
   * @param previous - Snapshot before the change.
   * @param independent - Whether to start a separate entry.
   * @returns Nothing.
   */
  function remember(previous = read(), independent = false) {
    if (restoring) return
    const input = document.activeElement
    if (!independent && input instanceof HTMLInputElement && input.type === 'range') {
      if (input === slider) return
      slider = input
      /**
       * End slider grouping and detach temporary listeners.
       * @returns Nothing.
       */
      const done = () => {
        if (slider === input) slider = undefined
        input.removeEventListener('change', done)
        input.removeEventListener('blur', done)
      }
      input.addEventListener('change', done)
      input.addEventListener('blur', done)
    }
    past.push(previous)
    if (past.length > limit) past.shift()
    future.length = 0
  }
  /**
   * Restore a snapshot from the chosen history branch.
   * @param redo - True to redo instead of undo.
   * @returns Nothing.
   */
  function step(redo = false) {
    const stack = redo ? future : past
    if (!stack.length) return
    slider = undefined
    const destination = redo ? past : future
    destination.push(read())
    restoring = true
    try {
      restore(stack.pop()!)
    } finally {
      restoring = false
    }
  }
  return {
    remember,
    step,
    canUndo: computed(() => !!past.length),
    canRedo: computed(() => !!future.length),
  }
}

// Dialog snapshots contain only their editable fields and immutable look objects.
/**
 * Track changes to dialog fields synchronously.
 * @param read - Callback that captures the current state.
 * @param restore - Callback that applies a snapshot.
 * @returns Dialog history controls.
 */
export function dialogHistory<T>(read: () => T, restore: (snapshot: T) => void) {
  const history = editHistory(read, restore)
  watch(read, (_, previous) => history.remember(previous), { flush: 'sync' })
  return history
}
/**
 * Route recognized undo and redo shortcuts.
 * @param e - Originating user interface event.
 * @param step - History callback.
 * @returns Whether the shortcut was consumed.
 */
export function historyKey(e: KeyboardEvent, step: (redo: boolean) => void) {
  const key = e.key.toLowerCase()
  if (!(e.ctrlKey || e.metaKey) || !['y', 'z'].includes(key)) return false
  e.preventDefault()
  e.stopPropagation()
  step(key === 'y' || e.shiftKey)
  return true
}
