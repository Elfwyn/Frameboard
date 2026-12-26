import type { Bindings } from './bindings'
import { useInvitation } from './useInvitation'
import { useDraftPublisher } from './useDraftPublisher'
import { usePeerRequests } from './usePeerRequests'
/**
 * Connect LAN session controls to the desktop editor.
 * @param bindings - Component props, models and event callbacks.
 * @returns Sharing state and commands.
 */
export function useShare(bindings: Bindings) {
  const invitation = useInvitation()
  const draftPublisher = useDraftPublisher({ ...invitation, ...bindings })
  const peerRequests = usePeerRequests({ ...invitation, ...bindings, ...draftPublisher })
  return { ...bindings, ...invitation, ...draftPublisher, ...peerRequests }
}
