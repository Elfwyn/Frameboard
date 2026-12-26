// This driver only exists in a temporary copy of dist. No test hooks in the app.
/**
 * Poll the isolated test controller for desktop interactions.
 * @param endpoint - Local command endpoint.
 * @returns A promise that resolves on completion.
 */
export async function driver(endpoint) {
  /**
   * Locate a control inside the desktop webview.
   * @param s - CSS selector.
   * @returns The matching element if present.
   */
  const q = (s) => document.querySelector(s)
  /**
   * Poll the webview for a control.
   * @param s - CSS selector.
   * @returns A promise resolving to the mounted element.
   */
  const wait = async (s) => {
    for (let i = 0; i < 100; i++) {
      if (q(s)) return q(s)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw Error(s + ' missing')
  }
  /**
   * Perform a requested desktop interaction.
   * @param cmd - Driver instruction.
   * @returns A promise resolving to the observed desktop state.
   */
  async function command(cmd) {
    if (cmd === 'api-stop') {
      ;(await wait('.api-active')).click()
      return {}
    }
    if (cmd.startsWith('api-')) {
      localStorage.setItem('frameboard-ribbon', 'off')
      if (q('.lan-drawer.expanded')) q('.lan-card .open-settings').click()
      else if (q('.editor')) {
        q('.lan-indicator').click()
        ;(await wait('.lan-card .open-settings')).click()
      } else {
        ;(await wait('.brand:enabled')).click()
        ;(await wait('.q-menu .open-settings')).click()
      }
      const toggle = await wait('.api-toggle[role=switch]')
      /**
       * Inspect current API permission controls.
       * @returns The selected access mode.
       */
      const state = () =>
        toggle.getAttribute('aria-checked') === 'true'
          ? q('.api-write[aria-pressed=true]')
            ? 'write'
            : 'read'
          : 'off'
      const before = state()
      /**
       * Wait for pending UI work to finish.
       * @returns A promise that resolves on completion.
       */
      const settled = async () => {
        await Promise.resolve()
        await wait('.api-settings[aria-busy=false]')
      }
      if (
        cmd === 'api-off' ||
        cmd === 'api-burst' ||
        cmd === 'api-fail' ||
        (before === 'off' && cmd !== 'api-state')
      ) {
        toggle.click()
        if (cmd === 'api-burst') for (let i = 0; i < 8; i++) toggle.click()
        await settled()
      }
      if (cmd === 'api-write' || cmd === 'api-read') {
        ;(await wait('.' + cmd)).click()
        await settled()
      }
      const result = {
        before,
        after: state(),
        badge: !!q('.api-active'),
        failed: !!q('.api-settings [role=alert]'),
      }
      q('.settings-close').click()
      for (let i = 0; i < 40 && q('.lan-settings'); i++) await new Promise((r) => setTimeout(r, 25))
      return result
    }
    if (cmd === 'address') {
      await wait('.frame')
      return { ip: (await window.__TAURI_INTERNALS__.invoke('share_addresses'))[0] }
    }
    if (cmd.startsWith('port:')) {
      if (q('.lan-drawer.expanded')) q('.lan-card .open-settings').click()
      else {
        ;(await wait('.brand:enabled')).click()
        ;(await wait('.q-menu .open-settings')).click()
      }
      const input = await wait('#lan-port')
      const previous = input.value
      /**
       * Simulate editing the LAN port field.
       * @param value - Candidate port text.
       * @returns A promise that resolves on completion.
       */
      const put = async (value) => {
        input.value = value
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await Promise.resolve()
      }
      const active = q('.port-active')?.textContent
      const invalid = []
      for (const bad of ['', '0', '-1', '1023', '65536', '1.5', '2e4', '6000', ' 3000']) {
        await put(bad)
        invalid.push(!!q('.port-save').disabled && !!q('#port-error').textContent.trim())
      }
      const wanted = cmd.slice(5)
      if (wanted === 'reset') q('.port-default').click()
      else await put(wanted)
      await Promise.resolve()
      q('.port-save').click()
      for (let n = 0; n < 30 && q('#lan-port'); n++)
        await new Promise((resolve) => setTimeout(resolve, 30))
      if (q('#lan-port')) throw Error('Could not save LAN settings')
      return { previous, active, invalid }
    }
    if (cmd === 'start' || cmd === 'busy') {
      localStorage.setItem('frameboard-ribbon', 'off')
      if (!q('.editor')) (await wait('.frame')).click()
      if (!q('.lan-drawer.expanded')) (await wait('.open-share')).click()
      ;(await wait('.lan-drawer.expanded .start-share:enabled')).click()
      if (cmd === 'busy') {
        const error = (await wait('.lan-start-error')).textContent
        return { errorShown: !!error, sharing: !!q('.lan-card textarea') }
      }
      const link = (await wait('.lan-card textarea')).value
      await wait('.lan-card img')
      return { link }
    }
    if (cmd === 'toggle') q('.lan-indicator').click()
    if (cmd === 'draw') {
      const d = await wait('.drawing')
      /**
       * Ignore pointer capture for synthetic events in the fixture.
       * @returns Nothing.
       */
      d.setPointerCapture = () => {}
      const r = d.getBoundingClientRect()
      for (const [i, name] of ['pointerdown', 'pointermove', 'pointermove', 'pointerup'].entries())
        d.dispatchEvent(
          new PointerEvent(name, {
            bubbles: true,
            pointerType: 'pen',
            pointerId: 6,
            clientX: r.x + r.width * (0.1 + i * 0.1),
            clientY: r.y + r.height * (0.22 + i * 0.01),
          }),
        )
    }
    if (cmd === 'undo') q('.editor .step-back').click()
    if (cmd === 'redo') q('.editor .step-forward').click()
    if (cmd === 'next') document.querySelectorAll('.frame')[1].click()
    if (cmd === 'stop') {
      if (!q('.lan-drawer.expanded')) q('.lan-indicator').click()
      ;(await wait('.stop-share')).click()
    }
    return {
      expanded: q('.lan-indicator')?.getAttribute('aria-expanded') === 'true',
      pens: Array.from(document.querySelectorAll('.drawing [data-kind=pen]'), (el) => [
        el.dataset.object,
        el.querySelector('polyline').getAttribute('points'),
      ]),
      layer: q('.drawing [data-kind=pip]')?.dataset.object,
      gallery: document.querySelectorAll('.gallery-strip button').length,
      editing: !!q('.editor'),
      platform:
        document.body.innerText.includes('Platform') ||
        Array.from(document.querySelectorAll('input,textarea')).some((e) => e.value === 'Platform'),
      preview: !!q('.player'),
      activePort: q('.lan-card textarea') ? new URL(q('.lan-card textarea').value).port : undefined,
      text: document.body.innerText.slice(-150),
    }
  }
  let result = ''
  for (;;) {
    const cmd = await (await fetch(endpoint, { method: 'POST', body: result })).text()
    result = ''
    if (cmd)
      try {
        result = JSON.stringify(await command(cmd))
      } catch (e) {
        result = JSON.stringify({ error: e.message })
      }
    await new Promise((resolve) => setTimeout(resolve, 75))
  }
}
