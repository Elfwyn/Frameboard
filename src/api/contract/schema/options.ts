import { curves } from '@/project/layers/effects'
import { boolean, numeric, measure, choice, list } from './fields'
import { layer } from './sceneChanges'

export const confirm = {
  const: true,
  description:
    'Only after the user explicitly approves this destructive action for the reviewed revision.',
}

export const sec = { ...numeric, minimum: 0, unit: 'seconds' }

export const positions = {
  ...list(sec),
  maxItems: 4096,
  description:
    'Absolute timeline seconds. Rounded to hundredths and sorted. Duplicate positions collapse.',
}

export const timingFields = {
  from: measure([0, 1], 'fraction'),
  to: measure([0, 1], 'fraction'),
  curve: choice(curves),
  reverse: boolean,
  magnification: measure([1, 12]),
}

export const look = {
  opacity: layer.opacity,
  rotation: layer.rotation,
  mirrorX: boolean,
  mirrorY: boolean,
}
