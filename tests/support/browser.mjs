import { chromium } from 'playwright'
import { createServer } from 'vite'

/**
 * Start the scenario's Vite server and a headless Chromium instance.
 * @param options - Vite server settings, including the scenario's preferred port.
 * @returns A promise resolving to the browser and server owned by the caller.
 */
export async function startBrowser(options) {
  const server = await createServer({ server: options })
  try {
    await server.listen()
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
    return { browser, server }
  } catch (error) {
    await server.close()
    throw error
  }
}
