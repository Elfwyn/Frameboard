import { ref } from 'vue'

// Stable manuscript keys, shared by the reader and the tool that owns the context.
export const helpTopic = ref('')
/**
 * Find the most specific active control or screen.
 * @returns The handbook topic key.
 */
export function contextualHelp() {
  /**
   * Resolve help metadata on a matching element.
   * @param selector - CSS selector.
   * @returns Its topic key if present.
   */
  const hovered = (selector: string) => document.querySelector<HTMLElement>(selector)?.dataset.help
  if (document.querySelector('.lan-settings form:focus-within')) return 'lanPort'
  if (document.querySelector('.api-settings:is(:hover, :focus-within), .api-active:hover'))
    return 'localApi'
  if (document.querySelector('.lan-settings, .open-settings:is(:hover, :focus-visible)'))
    return 'lanPort'
  if (document.querySelector('.lan-drawer.expanded, .lan-tab:is(:hover, :focus-visible)')) return 'lan'
  if (document.querySelector('.sync-dialog .q-card__actions')) return 'draftSync'
  if (document.querySelector('.sync-dialog')) return 'lanTimeout'
  if (document.querySelector('.remote .connection:hover')) return 'tablet'
  // Quasar submenus are teleported to the document body. Prefer the innermost open tool.
  const panels = Array.from(document.querySelectorAll<HTMLElement>('.q-menu [data-help-panel]'))
  const panel = panels.findLast((p) => p.getClientRects().length)
  const focus = document.activeElement?.closest<HTMLElement>('[data-help]')
  const menu =
    (focus?.closest('.q-menu') && focus.dataset.help) ||
    hovered('.q-menu [data-help]:hover') ||
    panel?.dataset.helpPanel
  if (menu) return menu
  const screen = document.querySelector<HTMLElement>(
    '.rhythm, .player, .scrubber, .video-library, .lightbox, .asset-dialog, .image-dialog',
  )
  if (screen)
    return (
      screen.querySelector<HTMLElement>('[data-help]:hover')?.dataset.help ||
      (focus && screen.contains(focus) && focus.dataset.help) ||
      screen.dataset.helpScreen ||
      'gallery'
    )
  const imageControls = document.querySelector('.image-controls:hover, .image-controls:focus-within')
  if (imageControls) return 'look'
  const editor = document.querySelector<HTMLElement>('.editor')
  if (editor) return hovered('.layer-panel [data-help]:hover') || editor.dataset.helpScreen || 'editor'
  if (document.querySelector('.q-menu .scene-commands')) return 'sceneMenu'
  return (
    hovered('.open-rhythm:hover, .asset-strips:hover, [data-help=rail]:hover') ||
    focus?.dataset.help ||
    hovered('[data-help]:hover') ||
    (document.querySelector('.gallery') ? 'gallery' : 'scenes')
  )
}
