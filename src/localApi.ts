import { Channel, invoke } from '@tauri-apps/api/core'
import { nextTick, onUnmounted, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { check, describe, fields, patch, Rejected, type Args } from './apiEdits'
import { empty, type Board, type Scene } from './model'
import { uuid } from './identity'
import type Editor from './Editor.vue'

type Message = { id: string; expires: number; request: Args }
type Access = '' | 'read' | 'write'
export const control: InjectionKey<{
  mode: Ref<Access>
  start: (write: boolean) => Promise<void>
  stop: () => Promise<void>
}> = Symbol('localApi')

type Workspace = {
  board: Ref<Board>
  selected: () => string | undefined
  editor: () => InstanceType<typeof Editor> | undefined
  previewing: () => boolean
  blocked: () => boolean
  diskCurrent: () => Promise<boolean>
  saved: () => Promise<boolean>
  choose: (id: string) => void
  open: (scene: Scene) => void
  preview: (index: number) => void
  close: () => void
  checkpoint: () => void
  undo: (redo: boolean) => void
  publish: () => void
}

export function useLocalApi(app: Workspace) {
  const mode = ref<Access>('')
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
      if (!own && mode.value) void stop()
    },
    { flush: 'sync' },
  )
  watch(() => mode.value && app.board.value, invalidate, { deep: true })
  watch(app.editor, invalidate)
  watch([app.selected, app.previewing], () => {
    if (mode.value) revision = uuid()
  })
  async function stop() {
    ++session
    mode.value = ''
    await invoke('disable_api')
  }
  onUnmounted(() => {
    if (mode.value) void stop()
  })
  async function start(write: boolean) {
    const board = app.board.value
    const grant = ++session
    const incoming = new Channel<Message>()
    incoming.onmessage = async (message) => {
      if (grant !== session) return
      let result
      try {
        result = await handle(message, grant)
      } catch (e) {
        result = { error: e instanceof Rejected ? e.message : 'invalid' }
      }
      if (grant === session) await invoke('api_response', { id: message.id, result })
    }
    await invoke('enable_api', { incoming, write })
    if (board !== app.board.value || grant !== session) {
      await stop()
      throw Error()
    }
    mode.value = write ? 'write' : 'read'
    invalidate()
  }
  provide(control, { mode, start, stop })

  function status() {
    const board = app.board.value,
      draft = app.editor()?.snapshot()
    return {
      version: 1,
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
      gallery: board.gallery?.map(({ id, title }) => ({ id, title })) ?? [],
    }
  }
  async function handle({ request: q, expires }: Message, grant: number) {
    const { op, id } = q,
      board = app.board.value,
      rows = board.scenes,
      editor = app.editor()
    const index = rows.findIndex((s) => s.id === id)
    const draft = editor?.snapshot()
    const target = draft && draft.scene.id === id ? draft.scene : rows[index]
    check(mode.value && Date.now() < expires, 'unavailable')
    if (op === 'status') {
      fields(q, 'op')
      return status()
    }
    if (op === 'scene') {
      fields(q, 'op id')
      check(target, 'not_found')
      check(!editor?.apiBusy(), 'busy')
      return { revision, draft: target === draft?.scene, scene: describe(target, board) }
    }
    check(mode.value === 'write', 'read_only')
    check(typeof q.revision === 'string')
    function guard() {
      check(grant === session && Date.now() < expires && revision === q.revision, 'stale')
      check(!app.blocked() && !app.editor()?.apiBusy(), 'busy')
      check(op === 'stop' ? app.previewing() : !app.previewing(), 'preview')
    }
    guard()
    check(await app.diskCurrent(), 'external_change')
    guard()
    const current = () => {
      check(target && (!draft || target === draft.scene), draft ? 'draft_open' : 'not_found')
      return target
    }
    let affected: string | undefined
    let broadcast = false
    function step() {
      past = Math.min(60, past + 1)
      future = 0
    }
    own = true
    try {
      switch (op) {
        case 'open':
        case 'select':
          fields(q, 'op revision id')
          check(!editor, 'draft_open')
          if (op === 'open') {
            app.open(current())
            ownedDraft = true
            past = future = 0
          } else app.choose(current().id)
          break
        case 'preview':
          fields(q, 'op revision id')
          current()
          if (editor) editor.runPreview()
          else app.preview(index)
          break
        case 'stop':
          fields(q, 'op revision')
          app.close()
          break
        case 'create':
        case 'edit': {
          fields(q, op === 'create' ? 'op revision changes' : 'op revision changes id')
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
          fields(q, 'op revision id position')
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
          fields(q, 'op revision')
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
        case 'save': {
          fields(q, 'op revision id')
          check(editor && ownedDraft, 'protected_draft')
          const changed = JSON.stringify(current()) !== JSON.stringify(rows[index])
          editor.save()
          past = changed ? 1 : 0
          future = 0
          ownedDraft = false
          break
        }
        default:
          throw new Rejected('invalid')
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
    return { ...status(), affected }
  }
  return { mode, stop, invalidate }
}
