export const columns = [
  'track',
  'lyrics',
  'action',
  'direction',
  'acting',
  'mood',
  'lighting',
  'effects',
  'sound',
  'music',
  'dialogue',
] as const
export type Column = (typeof columns)[number]
export const defaults: Column[] = ['action', 'direction', 'sound']
