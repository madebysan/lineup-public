export const EDGE_ORDER = ['clean', 'soft-to-medium', 'mainstream-edgy', 'dark', 'taboo-heavy']

const LEVEL3 = { low: 0, moderate: 1, high: 2, 'very high': 3 }
const LEVEL2 = { low: 0, moderate: 1, high: 2 }

export const TASTE_AXES = Object.freeze([
  {
    key: 'edge',
    label: 'Edge',
    max: 4,
    low: 'clean',
    high: 'taboo',
    valueLabels: EDGE_ORDER,
    read: (comedian) => EDGE_ORDER.indexOf(comedian.edge),
  },
  {
    key: 'actOut',
    label: 'Act-outs / voices',
    max: 3,
    low: 'none',
    high: 'constant',
    valueLabels: ['low', 'moderate', 'high', 'very high'],
    read: (comedian) => LEVEL3[comedian.joke_mechanics?.act_out_density],
  },
  {
    key: 'crowdWork',
    label: 'Crowd work',
    max: 3,
    low: 'scripted',
    high: 'all crowd',
    valueLabels: ['low', 'moderate', 'high', 'very high'],
    read: (comedian) => LEVEL3[comedian.joke_mechanics?.crowd_work_ratio],
  },
  {
    key: 'profanity',
    label: 'Profanity',
    max: 3,
    low: 'clean',
    high: 'filthy',
    valueLabels: ['low', 'moderate', 'high', 'very high'],
    read: (comedian) => LEVEL3[comedian.joke_mechanics?.profanity_rate],
  },
  {
    key: 'callback',
    label: 'Callbacks',
    max: 2,
    low: 'one-and-done',
    high: 'woven',
    valueLabels: ['low', 'moderate', 'high'],
    read: (comedian) => LEVEL2[comedian.joke_mechanics?.callback_use],
  },
])

export const DEFAULT_TASTE_TARGET = Object.freeze({
  edge: 2,
  actOut: 1,
  crowdWork: 1,
  profanity: 1,
  callback: 1,
})

export function readTasteVector(comedian) {
  const vector = {}
  for (const axis of TASTE_AXES) {
    const value = axis.read(comedian)
    vector[axis.key] = Number.isInteger(value) && value >= 0 ? value : null
  }
  return vector
}

export function matchTasteScore(target, vector) {
  let sum = 0
  let count = 0

  for (const axis of TASTE_AXES) {
    const value = vector[axis.key]
    if (value === null) continue
    sum += 1 - Math.abs(target[axis.key] - value) / axis.max
    count += 1
  }

  return count ? sum / count : 0
}

export function isDefaultTasteTarget(target) {
  return TASTE_AXES.every((axis) => target[axis.key] === DEFAULT_TASTE_TARGET[axis.key])
}
