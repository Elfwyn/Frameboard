import { nextTick } from 'vue'
import { Channel, invoke } from '@tauri-apps/api/core'
import { lanPort } from '../lanPort'
import { Notify } from 'quasar'
import { addImage, prepareFilter } from '@/project/storage/images'
import { checkEdit, type Receipt, type Request } from '../sharedDraft'
import { tr } from '@/app/i18n'
import type { useInvitation } from './useInvitation'
import type { Bindings } from './bindings'
import type { useDraftPublisher } from './useDraftPublisher'
/**
 * Start sharing and process incoming edits in order.
 * @param dependencies - Invitation settings, editor bindings and draft publisher.
 * @returns The LAN startup command.
 */
export function usePeerRequests(
  dependencies: ReturnType<typeof useInvitation> & Bindings & ReturnType<typeof useDraftPublisher>,
) {
  const {
    url,
    linkState,
    collapse,
    props,
    emit,
    publish,
    changed,
    address,
    starting,
    startError,
    expanded,
    content,
    stop,
    qr,
    fail,
  } = dependencies
  /**
   * Validate and apply a browser request.
   * @param raw - Serialized input.
   * @param link - Link active when the request arrived.
   * @returns A promise that resolves on completion.
   */
  async function receive(raw: string, link: string) {
    if (link !== url.value) return
    let id = ''
    try {
      const req: Request | Receipt = JSON.parse(raw)
      if (req.action === 'received') {
        if (linkState.receipt && linkState.receipt === req.receipt) {
          linkState.receipt = undefined
          collapse()
        }
        return
      }
      if (typeof req.id !== 'string' || !/^[a-f0-9-]{36}$/.test(req.id)) return
      id = req.id
      const editor = props.editor
      /**
       * Check whether the session changed during the request.
       * @returns Whether the request is obsolete.
       */
      const stale = () => {
        return (
          url.value !== link ||
          req.rev !== linkState.rev ||
          props.editor !== editor ||
          props.blocked ||
          editor?.busy()
        )
      }
      if (!editor || !linkState.current.draft || stale()) throw Error()
      switch (req.action) {
        case 'edit': {
          const draft = checkEdit(linkState.current.draft, req.draft, props.board)
          if (draft.scene.filter) await prepareFilter(draft.scene.image, draft.scene.filter)
          if (stale()) throw Error()
          editor.accept(draft)
          break
        }
        case 'import': {
          if (
            typeof req.url !== 'string' ||
            req.url.length > 26_666_700 ||
            typeof req.title !== 'string' ||
            !/^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)/.test(req.url)
          )
            throw Error()
          const img = new Image()
          img.src = req.url
          await img.decode()
          if (stale()) throw Error()
          const image = await addImage(req.url)
          if (link !== url.value || editor !== props.editor || !linkState.current.board) throw Error()
          const item = { image, title: req.title.slice(0, 160), id: crypto.randomUUID() }
          emit('append', item)
          ;(linkState.current.board.gallery ??= []).push(item)
          linkState.contextChanged = true
          publish({ ack: id, imported: image })
          return
        }
        case 'undo':
        case 'redo':
          editor.step(req.action === 'redo')
          break
        case 'save':
          linkState.closing = id
          editor.save()
          return
        case 'discard':
          linkState.closing = id
          emit('discard')
          return
        default:
          throw Error()
      }
      emit('remoteChange')
      await nextTick()
      changed(id)
    } catch {
      if (link === url.value && id) publish({ rejected: id })
    }
  }
  /**
   * Launch the host session and generate its QR code.
   * @returns A promise that resolves on completion.
   */
  async function start() {
    if (!address.value || !props.editor || starting.value) return
    if (props.editor.busy()) {
      Notify.create({ message: tr('lanBusy') })
      return
    }
    starting.value = true
    startError.value = ''
    const port = lanPort.value
    try {
      const incoming = new Channel<string>()
      let requests = Promise.resolve()
      const editor = props.editor
      const link = await invoke<string>('start_share', { incoming, ip: address.value, port })
      linkState.contextChanged = true
      linkState.receipt = crypto.randomUUID()
      url.value = link
      expanded.value = true
      if (content.value) content.value.scrollTop = 0
      if (editor !== props.editor) {
        stop()
        return
      }
      /**
       * Serialize incoming browser requests.
       * @param raw - Serialized input.
       * @returns Nothing.
       */
      incoming.onmessage = (raw) => {
        requests = requests.then(() => receive(raw, link))
      }
      changed()
      const { default: QRCode } = await import('qrcode')
      const image = await QRCode.toDataURL(link, { width: 480, margin: 4 })
      if (url.value === link) qr.value = image
    } catch (e) {
      if (e === 'ERR:lanPortUnavailable')
        startError.value = tr('lanPortUnavailable', { port: String(port) })
      else fail(e)
    } finally {
      starting.value = false
    }
  }
  return { start }
}
