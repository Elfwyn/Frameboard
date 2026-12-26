import { nextTick, onMounted, onUnmounted } from 'vue'
import { setMediaRoot } from '@/project/storage/images'
import { type Receipt } from '../sharedDraft'
import type { usePeerQueue } from './usePeerQueue'
import type { usePeerRevisions } from './usePeerRevisions'
/**
 * Manage the browser connection and its reconnect lifecycle.
 * @param dependencies - Connection settings, outgoing queue and revision handlers.
 * @returns Nothing.
 */
export function usePeerSocket(
  dependencies: ReturnType<typeof usePeerQueue> & ReturnType<typeof usePeerRevisions>,
) {
  const { secret, connection, update, editor, conflict, session, online, queue } = dependencies
  /**
   * Open the authenticated draft WebSocket.
   * @returns Nothing.
   */
  function connect() {
    if (!secret) return
    connection.socket = new WebSocket('ws://' + location.host + '/ws')
    /**
     * Refresh the timeout for missing host activity.
     * @returns Nothing.
     */
    const alive = () => {
      clearTimeout(connection.watchdog)
      connection.watchdog = window.setTimeout(() => connection.socket?.close(), 25000)
    }
    alive()
    /**
     * Send the invitation secret after connection.
     * @returns Nothing.
     */
    connection.socket.onopen = () => connection.socket?.send(secret)
    /**
     * Process host context, permissions and draft snapshots.
     * @param input - WebSocket message ({ data }).
     * @returns Nothing.
     */
    connection.socket.onmessage = ({ data }) => {
      alive()
      const msg = JSON.parse(data)
      if (msg.media) setMediaRoot(msg.media)
      else if ('context' in msg) connection.context = msg.context ?? undefined
      else if (typeof msg.rev === 'number') {
        update(msg)
        const peer = connection.socket
        // Confirm a mounted editor with its actual context and draft. A transport
        // handshake or an empty waiting screen is not a successful exchange.
        if (msg.receipt && msg.draft && connection.context && msg.history) {
          void nextTick(() => {
            if (
              peer &&
              peer === connection.socket &&
              peer.readyState === WebSocket.OPEN &&
              editor.value &&
              !conflict.value &&
              session.value === msg.session &&
              connection.rev === msg.rev
            )
              peer.send(JSON.stringify({ action: 'received', receipt: msg.receipt } satisfies Receipt))
          })
        }
      }
    }
    /**
     * Mark the peer offline and arrange a new connection.
     * @returns Nothing.
     */
    connection.socket.onclose = () => {
      clearTimeout(connection.watchdog)
      online.value = false
      connection.sent = false
      connection.retry = window.setTimeout(connect, 2500)
    }
  }
  /**
   * Warn before losing pending or conflicting browser edits.
   * @param e - Originating user interface event.
   * @returns Nothing.
   */
  function protect(e: BeforeUnloadEvent) {
    if (queue.length || conflict.value) {
      e.preventDefault()
      e.returnValue = true
    }
  }
  onMounted(() => {
    connect()
    window.addEventListener('beforeunload', protect)
  })
  onUnmounted(() => {
    window.removeEventListener('beforeunload', protect)
    clearTimeout(connection.retry)
    clearTimeout(connection.watchdog)
    if (connection.socket) {
      connection.socket.onclose = null
      connection.socket?.close()
    }
  })
}
