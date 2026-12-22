// Both the file picker and the local preview server use this list.
const extensions = ['mp3', 'm4a', 'aac', 'flac', 'wav', 'ogg', 'oga', 'opus', 'aif', 'aiff', 'wma']
export const audioAccept = extensions.map((ext) => '.' + ext).join(',')
export function audioExtension(name: string) {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  return name.includes('.') && extensions.includes(ext) ? ext : ''
}
export function audioAsset(name: unknown): name is string {
  return typeof name === 'string' && /^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name) && !!audioExtension(name)
}
