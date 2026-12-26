import type LanSettings from './LanSettings.vue'
import { computed, onUnmounted, ref, watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { lanPort } from '../lanPort'
import { Notify } from 'quasar'
import { type Update } from '../sharedDraft'
import { errorText } from '@/app/i18n'
/**
 * Manage the host invitation drawer and LAN addresses.
 * @returns Session status and invitation actions.
 */
export function useInvitation() {
  const linkState = {
    rev: 0,
    session: 0,
    current: { rev: 0, session: 0 } as Update,
    closing: undefined as string | undefined,
    contextChanged: true,
    receipt: undefined as string | undefined,
  }
  const preferences = ref<InstanceType<typeof LanSettings>>()
  const activePort = computed(() => (url.value ? new URL(url.value).port : ''))
  const startError = ref('')
  watch(lanPort, () => {
    startError.value = ''
  })
  const url = ref(''),
    qr = ref(''),
    expanded = ref(false),
    tab = ref<HTMLButtonElement>(),
    content = ref<HTMLElement>(),
    starting = ref(false)
  /**
   * Stop sharing and show a localized error.
   * @param e - Startup or communication error.
   * @returns Nothing.
   */
  function fail(e: unknown) {
    stop()
    Notify.create({ type: 'negative', message: errorText(e) })
  }
  const addresses = ref<string[]>([])
  const address = ref('')
  /**
   * Close the drawer and restore keyboard focus.
   * @returns Nothing.
   */
  function collapse() {
    if (content.value?.contains(document.activeElement)) tab.value?.focus({ preventScroll: true })
    expanded.value = false
  }
  /**
   * Open the address chooser or collapse the invitation.
   * @returns A promise that resolves on completion.
   */
  async function toggle() {
    if (expanded.value) {
      // When the user takes over, never retract a manually reopened drawer.
      linkState.receipt = undefined
      collapse()
      return
    }
    expanded.value = true
    if (content.value) content.value.scrollTop = 0
    if (!url.value) {
      address.value = ''
      try {
        addresses.value = await invoke<string[]>('share_addresses')
        address.value = addresses.value[0]
      } catch (e) {
        fail(e)
        return
      }
    }
  }
  /**
   * Scroll the expanded invitation into view.
   * @returns Nothing.
   */
  function revealCode() {
    if (expanded.value) content.value?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  /**
   * Close the LAN session and clear its invitation.
   * @returns Nothing.
   */
  function stop() {
    collapse()
    linkState.receipt = undefined
    if (!url.value) return
    url.value = qr.value = ''
    linkState.current = { rev: ++linkState.rev, session: linkState.session }
    void invoke('stop_share')
  }
  onUnmounted(stop)
  /**
   * Open local access settings.
   * @returns Nothing.
   */
  function settings() {
    preferences.value?.open()
  }
  return {
    url,
    linkState,
    fail,
    expanded,
    stop,
    collapse,
    address,
    starting,
    startError,
    content,
    qr,
    activePort,
    toggle,
    revealCode,
    addresses,
    settings,
    preferences,
    tab,
  }
}
