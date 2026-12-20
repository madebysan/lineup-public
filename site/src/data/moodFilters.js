export const MOOD_FILTERS = ['raw', 'witty', 'absurd', 'dark humor', 'charming', 'unhinged']

const capitalizeLabel = (label) => label.charAt(0).toUpperCase() + label.slice(1)

export const MOOD_FILTER_OPTIONS = [
  { label: 'All moods', value: '' },
  ...MOOD_FILTERS.map((mood) => ({ label: capitalizeLabel(mood.replace('-', ' ')), value: mood })),
]
