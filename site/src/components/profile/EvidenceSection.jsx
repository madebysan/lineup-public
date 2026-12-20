import { SectionLabel } from './profileUi';

// Claims arrive as rubric keys ("joke_mechanics: crowd-work"); show them as plain labels.
const CLAIM_LABELS = {
  topics: 'Topic',
  topic: 'Topic',
  persona: 'Persona',
  structure: 'Structure',
  delivery: 'Delivery',
  edge: 'Edge',
  edge_level: 'Edge',
  joke_mechanics: 'Joke mechanics',
  'joke type': 'Joke type',
  dominant_types: 'Joke type',
  emotional_register: 'Tone',
  crowd_work: 'Crowd work',
  crowd_work_ratio: 'Crowd work',
  'crowd-work ratio': 'Crowd work',
  callback_use: 'Callbacks',
  act_out_density: 'Act-outs',
  'act-out density': 'Act-outs',
  recurring_runner: 'Running bit',
  recurring_runners: 'Running bit',
  'recurring runner': 'Running bit',
  'topics/persona': 'Topic and persona',
  'persona/topic': 'Persona and topic',
};

function claimLabel(key) {
  const normalized = key.trim().toLowerCase();
  if (CLAIM_LABELS[normalized]) return CLAIM_LABELS[normalized];
  const words = normalized.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const INLINE_KEYS = { act_out: 'act-out', act_out_density: 'act-out density', edge_level: 'edge' };

function formatClaim(claim) {
  return claim
    .replace(/(^|\s\/\s)([A-Za-z][A-Za-z_/ -]{1,29}):\s/g, (match, lead, key) => `${lead}${claimLabel(key)}: `)
    .replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (key) => INLINE_KEYS[key] || key.replace(/_/g, ' '));
}

// Some quotes already include quotation marks; strip them so they aren't doubled.
function bareQuote(quote) {
  return String(quote || '').trim().replace(/^["“”]+|["“”]+$/g, '');
}

export function EvidenceSection({ evidence }) {
  if (!evidence || evidence.length === 0) return null;

  return (
    <div>
      <SectionLabel>Why this read</SectionLabel>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {evidence.map((item, index) => (
          <figure key={index} style={{ margin: 0 }}>
            <blockquote
              style={{
                fontFamily: 'var(--lineup-font-primary)',
                fontSize: 13.5,
                color: 'var(--dd-ink)',
                lineHeight: 1.55,
                margin: 0,
                paddingLeft: 12,
                borderLeft: '2px solid var(--dd-border)',
                fontStyle: 'italic',
              }}
            >
              “{bareQuote(item.quote)}”
            </blockquote>
            {item.claim && (
              <figcaption
                style={{
                  fontFamily: 'var(--lineup-font-metadata)',
                  fontSize: 10,
                  color: 'var(--dd-muted)',
                  marginTop: 4,
                  paddingLeft: 12,
                }}
              >
                {formatClaim(item.claim)}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}
