import { ref } from 'vue'
import blocked from './blockedPorts.json'

// Non-privileged TCP ports, excluding https://fetch.spec.whatwg.org/#port-blocking
export const defaultPort = 37357
const key = 'frameboard-lan-port'
export function portError(text: string) {
  const port = Number(text)
  if (!/^[0-9]{1,5}$/.test(text) || port < 1024 || port > 65535) return 'lanPortInvalid'
  return blocked.includes(port) ? 'lanPortBlocked' : undefined
}
const saved = localStorage.getItem(key)
export const lanPort = ref(saved && !portError(saved) ? Number(saved) : defaultPort)
export function savePort(text: string) {
  if (portError(text)) return false
  try {
    localStorage.setItem(key, String(Number(text)))
    lanPort.value = Number(text)
    return true
  } catch {
    return false
  }
}
