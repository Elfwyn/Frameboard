import { type WorkTools, inspectBoard, composition, beats } from './handlers/inspection'
import { boardEdit } from './handlers/boardEdit'
import { videoPreview, playback, exportAsset } from './handlers/outputs'
import { artwork } from './handlers/artwork'
import { check, fields, type Args } from './handlers/edits'
import { describe } from './handlers/sceneDescription'
import { type Scene } from '@/project/model'
import { uuid } from '@/project/identity'
import { range, prepareMedia, reference } from './handlers/media'
import { describeApi, acceptsExtra } from './contract/describe'
import { knownOperation, requestKeys } from './contract/operations'
import { isExtra } from './contract/commands'
import type { Message, Workspace, ApiSession } from './session'
import { applyMutation } from './mutation'
/**
 * Bind request handling to one API session.
 * @param app - Workspace adapter.
 * @param state - Session state.
 * @returns The asynchronous request handler.
 */
export function createDispatcher(app: Workspace, state: ApiSession) {
  const { mode } = state
  /**
   * Summarize the current workspace for API clients.
   * @returns Permissions, selection, history and public media metadata.
   */
  function status() {
    const board = app.board.value,
      draft = app.editor()?.snapshot()
    return {
      version: 1,
      capabilities: ['reference', 'import_image', 'capture', 'describe'],
      videos: state.shared ? [range(state.shared)] : [],
      mode: mode.value,
      revision: state.revision,
      title: board.title,
      selected: app.selected(),
      draft: draft?.scene.id,
      preview: app.previewing(),
      canSave: !!draft && state.ownedDraft,
      canUndo: state.past > 0,
      canRedo: state.future > 0,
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
              state.shared &&
              state.shared.clip.bytes === video.bytes &&
              state.shared.clip.file === video.file &&
              (state.shared.clip.relative ?? '') === (video.relative ?? '')
                ? state.shared.id
                : undefined,
          },
        })) ?? [],
    }
  }
  /**
   * Check request scope and route reads and writes.
   * @param input - Request body, expiry and ticket ({ request: q, expires, id: ticket }).
   * @param grant - Session generation at receipt.
   * @returns A promise resolving to the operation response.
   */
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
          hasVideo: !!state.shared,
          hasReference:
            !!board.gallery?.length || rows.some((s) => !!s.image) || !!editor?.snapshot().scene.image,
          canSave: !!editor && state.ownedDraft,
          canUndo: state.past > 0,
          canRedo: state.future > 0,
          hasScenes: rows.length > 0,
          canMove: rows.length > 1,
        },
        detail,
      )
    }
    if (isExtra(op)) check(acceptsExtra(op, q))
    if (op === 'inspect') return { revision: state.revision, ...inspectBoard(board, app.tools) }
    if (op === 'beats') return { revision: state.revision, ...beats(board, app.tools.transport, q) }
    const index = rows.findIndex((s) => s.id === id)
    const draft = editor?.snapshot()
    const target = draft && draft.scene.id === id ? draft.scene : rows[index]
    if (op === 'status') {
      return status()
    }
    if (op === 'scene') {
      check(target, 'not_found')
      check(!editor?.apiBusy(), 'busy')
      return { revision: state.revision, draft: target === draft?.scene, scene: describe(target, board) }
    }
    if (op === 'reference' || op === 'composition') {
      check(!editor?.apiBusy(), 'busy')
      check(q.revision === state.revision, 'stale')
      const picture =
        op === 'composition' ? await composition(board, q, draft) : await reference(q, board, target)
      check(grant === state.session && q.revision === state.revision && Date.now() < expires, 'stale')
      return { revision: state.revision, ...picture }
    }
    check(mode.value === 'write', 'read_only')
    check(typeof q.revision === 'string')
    /**
     * Reject stale, busy or incompatible writes.
     * @returns Nothing.
     */
    function guard() {
      check(grant === state.session && Date.now() < expires && state.revision === q.revision, 'stale')
      check(!app.blocked(op === 'playback') && !app.editor()?.apiBusy(), 'busy')
      check(
        op === 'playback' ||
          op === 'request_user' ||
          (op === 'stop' ? app.previewing() : !app.previewing()),
        'preview',
      )
    }
    /**
     * Recheck write access around a disk comparison.
     * @returns A promise that resolves on completion.
     */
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
      media = await prepareMedia(q, board, state.shared, verify)
      guard()
    }
    /**
     * Resolve the active target without crossing draft boundaries.
     * @returns The editable scene.
     */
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
        const jpeg = await videoPreview(q, state.shared)
        guard()
        return { revision: state.revision, ...jpeg }
      } else if (op === 'export') {
        check(!editor, 'draft_open')
        const result = await exportAsset(board, q.output as Args, state.shared, verify, ticket)
        check(grant === state.session && state.revision === q.revision, 'check_state')
        return { ...status(), ...result }
      } else if (op === 'playback') {
        check(!editor || app.previewing(), 'draft_open')
        const result = await playback(app.tools, q.action as Args, app.previewing())
        guard()
        state.revision = uuid()
        return { ...status(), ...result }
      } else if (op === 'display') {
        check(!editor, 'draft_open')
        for (const [key, val] of Object.entries(q.settings as Args)) {
          app.tools.display[key as keyof WorkTools['display']].value = val as boolean
        }
        state.revision = uuid()
        return status()
      } else if (op === 'request_user') {
        check(!editor || app.previewing(), 'draft_open')
        check((q.action === 'originals') === app.previewing(), 'preview')
        if (q.action === 'rhythm') check(app.tools.transport.length.value >= 0.03, 'no_audio')
        const offered = (state.revision = uuid())
        const until = Date.now() + 60000
        app.tools.offer(
          q.action as string,
          () =>
            grant === state.session &&
            offered === state.revision &&
            Date.now() < until &&
            !app.blocked(),
        )
        return { ...status(), pending: q.action }
      } else {
        check(!editor, 'draft_open')
        extra = await boardEdit(board, q, app.tools, verify)
      }
      await verify()
      guard()
    }
    return applyMutation({
      app,
      state,
      q,
      grant,
      media,
      art,
      extra,
      editor,
      draft,
      index,
      current,
      status,
      board,
    })
  }
  return handle
}
