import type Editor from '@/editor/Editor.vue'
import { computed, ref, shallowRef } from 'vue'
import { tr } from '@/app/i18n'
import { ribbonVisible } from '@/ui/ribbon/visibility'
import { provideTransport } from '@/playback/transport'
import { type Board, type Scene } from '@/project/model'
import { compose } from '@/project/timeline/spans'
import { uuid } from '@/project/identity'
import { type Action, type Draft, type History, type Request, type Update } from '../sharedDraft'
/**
 * Initialize the browser draft and outgoing request queue.
 * @returns Peer state, connection details and request controls.
 */
export function usePeerQueue() {
  const connection = {
    socket: undefined as WebSocket | undefined,
    retry: 0,
    watchdog: 0,
    rev: -1,
    context: undefined as Board | undefined,
    latest: undefined as Update | undefined,
    upload: undefined as { resolve: (name: string) => void; reject: () => void } | undefined,
    sent: false,
  }
  // The fragment is never part of an HTTP request or Referer.
  const token = location.hash.slice(1)
  if (token) {
    sessionStorage.setItem('link', token)
    history.replaceState(null, '', location.pathname)
  }
  const secret = token || sessionStorage.getItem('link')
  const editor = shallowRef<InstanceType<typeof Editor>>()
  const board = shallowRef<Board>({ title: '', scenes: [], offset: 0 })
  const draft = ref<Scene>()
  const linked = shallowRef<Draft['linked']>()
  const permissions = ref<History>({ undo: false, redo: false })
  const index = computed(() => board.value.scenes.findIndex((s) => s.id === draft.value?.id))
  const strips = computed(() => compose(board.value.scenes).strips[index.value])
  const preview = shallowRef<Scene[]>()
  provideTransport(
    board,
    computed(() => !!preview.value),
  )
  if (!localStorage.getItem('frameboard-ribbon')) ribbonVisible.value = true
  const online = ref(false),
    conflict = ref(false),
    pending = ref(false)
  const warning = ref(''),
    session = ref(-1)
  const generation = ref(0),
    locked = ref(false)
  const queue: Request[] = []
  /**
   * Send the next queued edit when the socket is ready.
   * @returns Nothing.
   */
  function flush() {
    locked.value = queue.some((r) => r.action !== 'edit' && r.action !== 'import')
    pending.value = !!queue.length
    if (
      !online.value ||
      conflict.value ||
      connection.sent ||
      !queue.length ||
      connection.socket?.readyState !== WebSocket.OPEN
    )
      return
    const head = queue[0]
    head.rev = connection.rev
    connection.sent = true
    connection.socket.send(JSON.stringify(head))
  }
  /**
   * Queue a snapshot of the current browser edit.
   * @returns Nothing.
   */
  function change() {
    if (!editor.value) return
    queue.push({ id: uuid(), action: 'edit', draft: editor.value.snapshot(), rev: connection.rev })
    flush()
  }
  /**
   * Queue a desktop history or session command.
   * @param action - Requested action.
   * @returns Nothing.
   */
  function action(action: Action) {
    if (queue.some((r) => r.action !== 'edit')) return
    queue.push({ id: uuid(), action, rev: connection.rev })
    flush()
  }
  /**
   * Request an image import through the desktop host.
   * @param url - Image data URL.
   * @param title - Display title.
   * @returns A promise resolving to the approved asset name.
   */
  function importImage(url: string, title: string) {
    return new Promise<string>((resolve, reject) => {
      connection.upload = {
        resolve,
        /**
         * Reject the pending image import.
         * @returns Nothing.
         */
        reject: () => reject(Error(tr('badImage'))),
      }
      queue.push({ id: uuid(), action: 'import', url, title, rev: connection.rev })
      flush()
    })
  }
  /**
   * Stop automatic updates and signal a draft conflict.
   * @returns Nothing.
   */
  function conflictDetected() {
    conflict.value = true
    connection.upload?.reject()
    connection.upload = undefined
  }
  return {
    session,
    connection,
    preview,
    draft,
    board,
    permissions,
    editor,
    generation,
    linked,
    queue,
    locked,
    pending,
    conflict,
    flush,
    online,
    warning,
    conflictDetected,
    secret,
    index,
    importImage,
    strips,
    change,
    action,
  }
}
