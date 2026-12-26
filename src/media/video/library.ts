import { invoke } from '@tauri-apps/api/core'
import { desktop, request } from './decode'

export type Clip = { token: string; file: string; bytes: number; relative?: string }

export type Title = { index: number; relative: string; file: string; local?: File }

export type Library = { token: string; titles: Title[] }

/**
 * Read supported titles from a selected directory.
 * @param files - Selected files.
 * @returns A promise resolving to a library or undefined on cancellation.
 */
export async function chooseFolder(files?: FileList): Promise<Library | undefined> {
  const token = crypto.randomUUID()
  const local = Array.from(files ?? [])
  const names = desktop
    ? await invoke<string[] | null>('pick_folder', { token })
    : local.map((f) => f.webkitRelativePath.split('/').slice(1).join('/') || f.name)
  if (!names) return
  const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const titles = names
    .map((relative, index) => ({
      index,
      relative,
      file: relative.split('/').at(-1)!,
      local: local[index],
    }))
    .filter(
      (t) =>
        desktop ||
        (/\.(mp4|mov|m4v|mkv|avi|webm|flv|wmv|mpg|mpeg|mxf|3gp|ogv|ts|mts|m2ts|vob)$/i.test(t.file) &&
          !/(^|\/)([.@]|#recycle|#snapshot)/.test(t.relative)),
    )
    .sort((a, b) => order.compare(a.relative, b.relative))
  if (!titles.length) throw Error('ERR:emptyFolder')
  return { token, titles }
}

/**
 * Release the native directory grant.
 * @param library - Opened video library.
 * @returns Nothing.
 */
export function closeFolder(library: Library) {
  if (desktop) void invoke('close_folder', { token: library.token })
}

/**
 * Open a specific approved library entry.
 * @param library - Opened library.
 * @param title - Selected entry.
 * @returns A promise resolving to the selected clip.
 */
export async function chooseTitle(library: Library, title: Title): Promise<Clip> {
  const token = crypto.randomUUID()
  const { relative, file, index, local } = title
  if (desktop) {
    const bytes = await invoke<number>('select_title', { library: library.token, token, index })
    return { token, file, relative, bytes }
  }
  await request(token, 'open', local)
  return { token, file, relative, bytes: local!.size }
}

/**
 * Open an individual file for decoding.
 * @param file - Selected file.
 * @returns A promise resolving to the clip or undefined on cancellation.
 */
export async function chooseClip(file?: File): Promise<Clip | undefined> {
  const token = crypto.randomUUID()
  if (desktop) {
    const picked = await invoke<[string, number] | null>('pick_video', { token })
    if (picked) return { token, file: picked[0], bytes: picked[1] }
  } else if (file) {
    await request(token, 'open', file)
    return { token, file: file.name, bytes: file.size }
  }
}

/**
 * Release the selected decoder session.
 * @param token - Video session identifier.
 * @returns A promise that resolves on completion.
 */
export async function closeClip(token: string) {
  if (desktop) await invoke('close_video', { token })
  else await request(token, 'close')
}
