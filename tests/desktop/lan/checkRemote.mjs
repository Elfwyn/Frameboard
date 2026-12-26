import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

/**
 * Check the invitation handshake and compare synchronized drawings.
 * @param fixture - Shared test data and interaction helpers.
 * @returns A promise resolving to remote page state and helpers for subsequent checks.
 */
export async function checkRemote(fixture) {
  const { page, link, firstShare, desktop, combined, origin, dir } = fixture

  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', (err) => {
    errors.push(err)
    console.error(err.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().replaceAll(link, '[link]'))
  })
  await page.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      /**
       * Track the socket and received drafts for comparison.
       * @param args - WebSocket URL and optional subprotocols.
       * @returns Nothing.
       */
      constructor(...args) {
        super(...args)
        window.socket = this
        this.addEventListener('message', (e) => {
          const frame = JSON.parse(e.data)
          if (frame.draft) window.received = frame
        })
      }
      /**
       * Record submitted drafts before forwarding them.
       * @param data - Outgoing WebSocket message.
       * @returns Nothing.
       */
      send(data) {
        if (data.startsWith('{')) {
          const request = JSON.parse(data)
          if (request.draft) window.submitted = request.draft
        }
        super.send(data)
      }
    }
  })
  /**
   * Locate a test element.
   * @param s - CSS selector.
   * @returns The matching locator.
   */
  const q = (s) => page.locator(s)
  await page.goto(firstShare.link)
  await page.waitForTimeout(500)
  assert.equal(await q('.editor').count(), 0)
  assert.equal((await desktop('read')).expanded, true)
  // Even an authenticated, read-only socket that never confirms the draft
  // must leave the invitation visible.
  await page.evaluate(
    (token) =>
      new Promise((resolve, reject) => {
        const probe = new WebSocket('ws://' + location.host + '/ws')
        /**
         * Authenticate the temporary read-only test socket.
         * @returns Nothing.
         */
        probe.onopen = () => probe.send(token)
        /**
         * Reject the pending connection check.
         * @returns Nothing.
         */
        probe.onerror = () => reject(Error('probe failed'))
        /**
         * Resolve the probe after receiving its first draft.
         * @param input - Incoming socket event ({ data }).
         * @returns Nothing.
         */
        probe.onmessage = ({ data }) => {
          if (JSON.parse(data).draft) {
            probe.close()
            resolve()
          }
        }
      }),
    new URL(link).hash.slice(1),
  )
  assert.equal((await desktop('read')).expanded, true)
  await page.goto('about:blank')
  await page.goto(link)
  const drawing = q('.drawing')
  await drawing.waitFor()
  await page.waitForFunction(() => document.querySelector('.drawing img')?.naturalWidth)
  assert.equal((await desktop('read')).expanded, false)
  await desktop('toggle')
  assert.equal((await desktop('read')).expanded, true)
  await combined(page)
  const media = await q('.drawing img').first().getAttribute('src')
  const base = new URL(media, origin)
  await writeFile(dir + '/project/images/hidden.png', 'not public')
  assert.equal((await fetch(new URL('hidden.png', base))).status, 404)
  const pens = q('.drawing [data-kind=pen]')
  await desktop('draw')
  await pens.first().waitFor()
  /**
   * Compare pen coordinates between the desktop and peer.
   * @returns A promise resolving to the synchronized drawing coordinates.
   */
  const compare = async () => {
    const remote = await pens.evaluateAll((list) =>
      list.map((el) => [el.dataset.object, el.querySelector('polyline').getAttribute('points')]),
    )
    assert.deepEqual((await desktop('read')).pens, remote)
    return remote
  }
  const first = await compare()
  const r = await drawing.boundingBox()
  await page.mouse.move(r.x + 80, r.y + 240)
  await page.mouse.down()
  await page.mouse.move(r.x + 280, r.y + 260, { steps: 10 })
  assert.equal((await desktop('read')).pens.length, 1)
  await page.mouse.up()
  await q('.connection').filter({ hasText: 'Storyboard' }).waitFor()
  const both = await compare()
  assert.equal(both.length, 2)
  assert.equal((await desktop('read')).expanded, true)
  await desktop('toggle')
  assert.equal((await desktop('read')).expanded, false)
  console.log('Drawer waits for draft receipt and respects manual toggle OK')
  await desktop('undo')
  await pens.nth(1).waitFor({ state: 'detached' })
  assert.deepEqual(await compare(), first)
  await q('.editor .step-forward').tap()
  await pens.nth(1).waitFor()
  assert.deepEqual(await compare(), both)
  console.log('Bidirectional pen geometry, IDs, step boundaries and history OK')
  return { errors, q, drawing, base, pens, compare, first, r, both }
}
