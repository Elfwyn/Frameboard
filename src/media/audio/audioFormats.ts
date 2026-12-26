// Both the file picker and the local preview server use this list.
const extensions = ['mp3', 'm4a', 'aac', 'flac', 'wav', 'ogg', 'oga', 'opus', 'aif', 'aiff', 'wma']
export const audioAccept = extensions.map((ext) => '.' + ext).join(',')
/**
 * Check the audio filename suffix.
 * @param name - File name.
 * @returns The supported lowercase extension or an empty string.
 */
export function audioExtension(name: string) {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  return name.includes('.') && extensions.includes(ext) ? ext : ''
}
/**
 * Check that an audio file can be addressed safely.
 * @param name - File name.
 * @returns Whether the name and format are supported.
 */
export function audioAsset(name: unknown): name is string {
  return typeof name === 'string' && /^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name) && !!audioExtension(name)
}
