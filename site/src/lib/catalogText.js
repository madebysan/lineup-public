// 58 catalog entries carry pipeline boilerplate instead of a description
// ("X is an approved comedy entity in the standup discovery database. …"). Treat it as missing.
const PLACEHOLDER_DESCRIPTION = /approved comedy entity in the standup discovery database/i

export function realText(value) {
  const text = String(value || '').trim()
  return PLACEHOLDER_DESCRIPTION.test(text) ? '' : text
}

// Search compares spellings, not typography: "eric andre" finds Eric André, "louis ck"
// finds Louis C.K., and a phone's curly apostrophe matches a straight one.
export function searchFold(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f.]/g, '')
    .replace(/[‘’]/g, "'")
    .toLowerCase()
}

// Short description for list rows and page metadata.
export function shortDescription(comedian) {
  return realText(comedian?.style_description)
    || realText(comedian?.bio)
    || realText(comedian?.biography)
    || realText(comedian?.style_summary)
}

// The profile's single opening paragraph: the specific style read when there is one.
export function leadDescription(comedian) {
  return realText(comedian?.style_summary) || shortDescription(comedian)
}
