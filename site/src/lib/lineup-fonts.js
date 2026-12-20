const FONT_VARIABLES = {
  primary: '--lineup-font-primary',
  metadata: '--lineup-font-metadata',
}

const FONT_FALLBACKS = {
  primary: "'Space Grotesk', sans-serif",
  metadata: "'Fira Code', monospace",
}

const COLOR_VARIABLES = {
  primary: '--dd-primary',
}

const COLOR_FALLBACKS = {
  primary: '#b13a2f',
}

export function resolveLineupFontFamily(role) {
  if (typeof document === 'undefined') return FONT_FALLBACKS[role]
  return getComputedStyle(document.documentElement).getPropertyValue(FONT_VARIABLES[role]).trim()
    || FONT_FALLBACKS[role]
}

function parseColorChannels(value) {
  const hexMatch = value.match(/^#([\da-f]{3}|[\da-f]{6})$/i)
  if (hexMatch) {
    const hex = hexMatch[1].length === 3
      ? hexMatch[1].split('').map((character) => character.repeat(2)).join('')
      : hexMatch[1]
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ]
  }

  const rgbMatch = value.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
  return rgbMatch
    ? [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])]
    : null
}

export function resolveLineupColor(role, alpha = 1) {
  const fallback = COLOR_FALLBACKS[role]
  const value = typeof document === 'undefined'
    ? fallback
    : getComputedStyle(document.documentElement).getPropertyValue(COLOR_VARIABLES[role]).trim() || fallback
  if (alpha >= 1) return value

  const [red, green, blue] = parseColorChannels(value) || parseColorChannels(fallback)
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}
