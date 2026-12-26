import { invoke, isTauri } from '@tauri-apps/api/core'

/**
 * Run a workspace command via IPC or the development server.
 * @param command - Command name.
 * @param args - Command arguments.
 * @returns A promise resolving to the command response text.
 */
export async function call(command: string, args: Record<string, string> = {}) {
  if (isTauri()) return invoke<string>(command, args)
  return (await browserRequest(command, args)).text()
}

/**
 * Send a workspace command to the development server.
 * @param command - Command name.
 * @param args - Command arguments.
 * @returns A promise resolving to the successful HTTP response.
 */
export async function browserRequest(command: string, args: Record<string, string>) {
  const r = await fetch('/_frameboard', {
    method: 'POST',
    headers: { 'X-Frameboard': '1' },
    body: JSON.stringify({ command, ...args }),
  })
  if (!r.ok) throw Error(await r.text())
  return r
}

/**
 * Encode a local file for transport.
 * @param file - Selected file.
 * @returns A promise resolving to the file contents as a data URL.
 */
export function dataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    /**
     * Resolve the pending file read with the data URL.
     * @returns Nothing.
     */
    reader.onload = () => resolve(reader.result as string)
    /**
     * Reject the pending file read with the reader error.
     * @returns Nothing.
     */
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/**
 * Save a file through the desktop picker or browser.
 * @param blob - File contents.
 * @param name - Suggested file name.
 * @returns A promise resolving to the desktop result or no value in the browser.
 */
export async function download(blob: Blob, name: string) {
  name = name.replace(/[^\p{L}\p{N} ._-]/gu, '_')
  if (isTauri()) return call('export_file', { name, data: (await dataUrl(blob)).split(',')[1] })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
