import {
  type WorkTools,
  inspectBoard,
  composition,
  beats,
  boardEdit,
  videoPreview,
  playback,
  exportAsset,
} from './apiWork'
import { updateCurrent } from './workspace'
import { artwork } from './apiArt'
import { Channel, invoke } from '@tauri-apps/api/core'
import { nextTick, onUnmounted, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { check, describe, fields, patch, Rejected, type Args } from './apiEdits'
import { empty, type Board, type Scene } from './model'
import { uuid } from './identity'
import { range, prepareMedia, reference, type SharedVideo } from './apiMedia'
import type { Clip, FrameIndex } from './video'
import { bounds, describeApi, knownOperation, requestKeys, isExtra, acceptsExtra } from './apiContract'
import type Editor from './Editor.vue'

type Message = { id: string; expires: number; request: Args }
type Access = '' | 'read' | 'write'
export const control: InjectionKey<{
  shareVideo: (clip: Clip, source: FrameIndex) => Promise<void>
  sharedTitle: Ref<string>
  videoKey: Ref<string>
  mode: Ref<Access>
  switching: Ref<boolean>
  error: Ref<'' | 'apiError' | 'apiStopError'>
  change: (next: Access) => Promise<void>
}> = Symbol('localApi')

type Workspace = {
  board: Ref<Board>
  selected: () => string | undefined
  editor: () => InstanceType<typeof Editor> | undefined
  previewing: () => boolean
  blocked: (playback?: boolean) => boolean
  tools: WorkTools
  diskCurrent: () => Promise<boolean>
  saved: () => Promise<boolean>
  choose: (id: string) => void
  open: (scene: Scene) => void
  preview: (index: number) => void
  close: () => void
  discard: () => void
  checkpoint: () => void
  undo: (redo: boolean) => void
  publish: () => void
}

export function useLocalApi(app: Workspace) {
  let shared: SharedVideo | undefined
  const videoKey = ref('')
  const sharedTitle = ref('')
  async function shareVideo(clip: Clip, source: FrameIndex) {
    const grant = session
    check(mode.value === 'write' && !switching.value && source.times.length)
    const remove = clip.token === videoKey.value
    const key = uuid()
    await invoke('share_api_video', { source: remove ? null : clip.token, key })
    if (grant !== session) return
    shared = remove ? undefined : { id: uuid(), clip: { ...clip, token: key }, source }
    sharedTitle.value = remove ? '' : clip.file
    videoKey.value = remove ? '' : clip.token
    invalidate()
  }
  const mode = ref<Access>('')
  const switching = ref(false)
  const error = ref<'' | 'apiError' | 'apiStopError'>('')
  let session = 0,
    revision = '',
    own = false,
    ownedDraft = false,
    past = 0,
    future = 0
  function invalidate() {
    if (!mode.value) return
    revision = uuid()
    if (!own) {
      past = future = 0
      ownedDraft = false
    }
  }
  // An import, external refresh or manual workspace undo may expose a
  // different project. Never carry the grant across a board replacement.
  watch(
    app.board,
    () => {
      if (!own && (mode.value || switching.value)) stop()
    },
    { flush: 'sync' },
  )
  watch(() => mode.value && app.board.value, invalidate, { deep: true })
  watch(app.editor, invalidate)
  watch([app.selected, app.previewing], () => {
    if (mode.value) revision = uuid()
  })
  // The dialog and the desktop badge use the same session state. Revoke
  // before changing permissions, so an old reader can never become a writer.
  async function change(next: Access) {
    if (switching.value || next === mode.value || (!mode.value && next === 'write')) return
    const board = app.board.value
    const grant = ++session
    shared = undefined
    videoKey.value = ''
    sharedTitle.value = ''
    switching.value = true
    error.value = ''
    try {
      if (mode.value) {
        await invoke('disable_api')
        mode.value = ''
      }
      if (!next || board !== app.board.value || grant !== session) return
      const incoming = new Channel<Message>()
      incoming.onmessage = async (message) => {
        if (grant !== session) return
        let result
        try {
          result = switching.value ? { error: 'busy' } : await handle(message, grant)
        } catch (e) {
          result = { error: e instanceof Rejected ? e.message : 'invalid' }
        }
        if (grant === session) await invoke('api_response', { id: message.id, result })
      }
      await invoke('enable_api', { incoming, write: next === 'write' })
      if (board !== app.board.value || grant !== session) {
        await invoke('disable_api')
        return
      }
      mode.value = next
      invalidate()
    } catch {
      // Ignore callbacks even when IPC failed after starting a listener.
      ++session
      try {
        await invoke('disable_api')
        mode.value = ''
        if (next) error.value = 'apiError'
      } catch {
        error.value = 'apiStopError'
      }
    } finally {
      switching.value = false
    }
  }
  function stop() {
    if (switching.value) ++session
    else void change('')
  }
  onUnmounted(stop)
  provide(control, { shareVideo, videoKey, sharedTitle, mode, switching, error, change })

  function status() {
    const board = app.board.value,
      draft = app.editor()?.snapshot()
    return {
      version: 1,
      capabilities: ['reference', 'import_image', 'capture', 'describe'],
      videos: shared ? [range(shared)] : [],
      mode: mode.value,
      revision,
      title: board.title,
      selected: app.selected(),
      draft: draft?.scene.id,
      preview: app.previewing(),
      canSave: !!draft && ownedDraft,
      canUndo: past > 0,
      canRedo: future > 0,
      scenes: board.scenes.map(({ id, title, duration }) => ({ id, title, duration })),
      gallery:
        board.gallery?.map(({ id, title, video }) => ({
          id,
          title,
          video: video && {
            frame: video.frame,
            timeUs: video.timeUs,
            chapter: video.chapter,
            sourceId:
              shared &&
              shared.clip.bytes === video.bytes &&
              shared.clip.file === video.file &&
              (shared.clip.relative ?? '') === (video.relative ?? '')
                ? shared.id
                : undefined,
          },
        })) ?? [],
    }
  }
  async function handle({ request: q, expires, id: ticket }: Message, grant: number) {
    const { op, id } = q,
      board = app.board.value,
      rows = board.scenes,
      editor = app.editor()
    const modeNow = mode.value
    check(modeNow && Date.now() < expires, 'unavailable')
    check(knownOperation(op))
    fields(q, requestKeys(op))
    if (op === 'describe') {
      const detail = q.operation
      if (detail !== undefined) {
        check(typeof detail === 'string')
        check(knownOperation(detail), 'not_found')
      }
      return describeApi(
        {
          mode: modeNow,
          view: app.previewing() ? 'preview' : editor ? 'draft' : 'table',
          busy: app.blocked(true),
          playing: app.tools.transport.playing.value,
          hasTrack: !!app.board.value.track,
          hasGallery: !!board.gallery?.length,
          audioReady: !!app.tools.transport.peaks.value && !app.tools.transport.loading.value,
          editorBusy: !!editor?.apiBusy(),
          hasVideo: !!shared,
          hasReference:
            !!board.gallery?.length || rows.some((s) => !!s.image) || !!editor?.snapshot().scene.image,
          canSave: !!editor && ownedDraft,
          canUndo: past > 0,
          canRedo: future > 0,
          hasScenes: rows.length > 0,
          canMove: rows.length > 1,
        },
        detail,
      )
    }
    if (isExtra(op)) check(acceptsExtra(op, q))
    if (op === 'inspect') return { revision, ...inspectBoard(board, app.tools) }
    if (op === 'beats') return { revision, ...beats(board, app.tools.transport, q) }
    const index = rows.findIndex((s) => s.id === id)
    const draft = editor?.snapshot()
    const target = draft && draft.scene.id === id ? draft.scene : rows[index]
    if (op === 'status') {
      return status()
    }
    if (op === 'scene') {
      check(target, 'not_found')
      check(!editor?.apiBusy(), 'busy')
      return { revision, draft: target === draft?.scene, scene: describe(target, board) }
    }
    if (op === 'reference' || op === 'composition') {
      check(!editor?.apiBusy(), 'busy')
      check(q.revision === revision, 'stale')
      const picture =
        op === 'composition' ? await composition(board, q, draft) : await reference(q, board, target)
      check(grant === session && q.revision === revision && Date.now() < expires, 'stale')
      return { revision, ...picture }
    }
    check(mode.value === 'write', 'read_only')
    check(typeof q.revision === 'string')
    function guard() {
      check(grant === session && Date.now() < expires && revision === q.revision, 'stale')
      check(!app.blocked(op === 'playback') && !app.editor()?.apiBusy(), 'busy')
      check(
        op === 'playback' ||
          op === 'request_user' ||
          (op === 'stop' ? app.previewing() : !app.previewing()),
        'preview',
      )
    }
    async function verify() {
      guard()
      check(await app.diskCurrent(), 'external_change')
      guard()
    }
    await verify()
    guard()
    let media: Awaited<ReturnType<typeof prepareMedia>> | undefined
    if (op === 'import_image' || op === 'capture') {
      check(!editor, 'draft_open')
      media = await prepareMedia(q, board, shared, verify)
      guard()
    }
    const current = () => {
      check(target && (!draft || target === draft.scene), draft ? 'draft_open' : 'not_found')
      return target
    }
    let extra: Awaited<ReturnType<typeof boardEdit>> | undefined
    let art: Scene | undefined
    if (isExtra(op) && op !== 'discard') {
      if (op === 'art') art = await artwork(board, current(), q.action as Args)
      else if (op === 'frame_preview') {
        check(!editor, 'draft_open')
        const jpeg = await videoPreview(q, shared)
        guard()
        return { revision, ...jpeg }
      } else if (op === 'export') {
        check(!editor, 'draft_open')
        const result = await exportAsset(board, q.output as Args, shared, verify, ticket)
        check(grant === session && revision === q.revision, 'check_state')
        return { ...status(), ...result }
      } else if (op === 'playback') {
        check(!editor || app.previewing(), 'draft_open')
        const result = await playback(app.tools, q.action as Args, app.previewing())
        guard()
        revision = uuid()
        return { ...status(), ...result }
      } else if (op === 'display') {
        check(!editor, 'draft_open')
        for (const [key, val] of Object.entries(q.settings as Args)) {
          app.tools.display[key as keyof WorkTools['display']].value = val as boolean
        }
        revision = uuid()
        return status()
      } else if (op === 'request_user') {
        check(!editor || app.previewing(), 'draft_open')
        check((q.action === 'originals') === app.previewing(), 'preview')
        if (q.action === 'rhythm') check(app.tools.transport.length.value >= 0.03, 'no_audio')
        const offered = (revision = uuid())
        const until = Date.now() + 60000
        app.tools.offer(
          q.action as string,
          () => grant === session && offered === revision && Date.now() < until && !app.blocked(),
        )
        return { ...status(), pending: q.action }
      } else {
        check(!editor, 'draft_open')
        extra = await boardEdit(board, q, app.tools, verify)
      }
      await verify()
      guard()
    }
    let affected: string | undefined
    let broadcast = false
    function step() {
      past = Math.min(bounds.history, past + 1)
      future = 0
    }
    own = true
    try {
      switch (op) {
        case 'import_image':
        case 'capture': {
          check(media)
          app.checkpoint()
          board.gallery ??= []
          board.gallery.push(media.concept)
          if (media.scene) {
            rows.push(media.scene)
            affected = media.scene.id
            await nextTick()
            app.choose(affected)
          }
          step()
          break
        }
        case 'open':
        case 'select':
          check(!editor, 'draft_open')
          if (op === 'open') {
            app.open(current())
            ownedDraft = true
            past = future = 0
          } else app.choose(current().id)
          break
        case 'preview':
          current()
          if (editor) editor.runPreview()
          else app.preview(index)
          break
        case 'stop':
          app.close()
          break
        case 'create':
        case 'edit': {
          check(!editor || op === 'edit', 'draft_open')
          const source = op === 'create' ? empty() : current()
          const scene = patch(board, source, q.changes, !!draft)
          check(op === 'create' || JSON.stringify(source) !== JSON.stringify(scene), 'unchanged')
          affected = scene.id
          if (editor && draft) {
            editor.accept({ ...draft, scene })
            broadcast = true
          } else {
            app.checkpoint()
            if (op === 'create') rows.push(scene)
            else rows[index] = scene
            await nextTick()
            app.choose(scene.id)
          }
          step()
          break
        }
        case 'move': {
          check(!editor, 'draft_open')
          const to = q.position
          check(typeof to === 'number' && Number.isInteger(to) && to >= 1 && to <= rows.length)
          const row = current()
          check(to - 1 !== index, 'unchanged')
          app.checkpoint()
          rows.splice(index, 1)
          rows.splice(to - 1, 0, row)
          await nextTick()
          app.choose(row.id)
          step()
          break
        }
        case 'undo':
        case 'redo': {
          const redo = op === 'redo'
          check(redo ? future : past, 'no_history')
          if (editor) {
            editor.step(redo)
            broadcast = true
          } else app.undo(redo)
          past += redo ? 1 : -1
          future += redo ? -1 : 1
          break
        }
        case 'discard':
          check(editor && ownedDraft, 'protected_draft')
          current()
          app.discard()
          past = future = 0
          ownedDraft = false
          break
        case 'save': {
          check(editor && ownedDraft, 'protected_draft')
          const changed = JSON.stringify(current()) !== JSON.stringify(rows[index])
          editor.save()
          past = changed ? 1 : 0
          future = 0
          ownedDraft = false
          break
        }
        default: {
          if (art) {
            affected = art.id
            if (editor && draft) {
              editor.accept({ ...draft, scene: art })
              broadcast = true
            } else {
              app.checkpoint()
              rows[index] = art
              await nextTick()
              app.choose(art.id)
            }
          } else {
            check(extra)
            app.checkpoint()
            updateCurrent(app.board.value, extra.b)
            affected = extra.affected
            await nextTick()
            if (extra.select) app.choose(extra.select)
          }
          step()
        }
      }
      revision = uuid()
      await nextTick()
      if (broadcast) app.publish()
    } finally {
      own = false
    }
    const applied = revision
    check(await app.saved(), 'check_state')
    check(applied === revision && grant === session, 'check_state')
    return { ...status(), affected, galleryId: media?.concept.id ?? extra?.galleryId }
  }
  return { mode, switching, stop, invalidate }
}
