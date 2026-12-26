import { usePeerQueue } from './usePeerQueue'
import { usePeerRevisions } from './usePeerRevisions'
import { usePeerSocket } from './usePeerSocket'
/**
 * Assemble the browser editor session.
 * @returns Remote draft, status and synchronization commands.
 */
export function useRemote() {
  const peerQueue = usePeerQueue()
  const peerRevisions = usePeerRevisions(peerQueue)
  usePeerSocket({ ...peerQueue, ...peerRevisions })
  return { ...peerQueue, ...peerRevisions }
}
