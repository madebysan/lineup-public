import { SectionLabel, TagButton } from './profileUi';

const AXIS_LEVELS = { low: 1, moderate: 2, high: 3, 'very high': 4 };
const MECHANIC_AXES = [
  { key: 'act_out_density', label: 'Act-outs / voices' },
  { key: 'crowd_work_ratio', label: 'Crowd work' },
  { key: 'callback_use', label: 'Callbacks' },
  { key: 'profanity_rate', label: 'Profanity' },
];

function MechanicBar({ label, value }) {
  const level = AXIS_LEVELS[value] || 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          fontFamily: 'var(--lineup-font-metadata)',
          fontSize: 11,
          color: 'var(--dd-ink-secondary)',
          width: 120,
          flexShrink: 0,
        }}
      >
        {label}
      </span>
      <span style={{ display: 'flex', gap: 3, flex: 1 }}>
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            style={{
              height: 6,
              flex: 1,
              borderRadius: 'var(--lineup-radius-sm)',
              background: segment <= level ? 'var(--dd-ink)' : 'var(--dd-border-subtle)',
            }}
          />
        ))}
      </span>
      <span
        style={{
          fontFamily: 'var(--lineup-font-metadata)',
          fontSize: 10,
          color: 'var(--dd-muted)',
          width: 64,
          textAlign: 'right',
          flexShrink: 0,
        }}
      >
        {value || '—'}
      </span>
    </div>
  );
}

// Types the meter bars already show (act-outs, crowd work, callbacks) aren't repeated as chips.
const METERED_TYPE = /act-out|character voice|crowd|callback/i;

export function MechanicsSection({ mechanics }) {
  if (!mechanics) return null;
  const hasAxes = MECHANIC_AXES.some((axis) => mechanics[axis.key]);
  const types = (mechanics.dominant_types || []).filter((type) => !(hasAxes && METERED_TYPE.test(type)));
  if (!hasAxes && types.length === 0) return null;

  return (
    <div>
      <SectionLabel>Joke mechanics</SectionLabel>
      {types.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {types.map((type) => (
            <TagButton key={type} label={type} muted />
          ))}
        </div>
      )}
      {hasAxes && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {MECHANIC_AXES.map((axis) => (
            <MechanicBar key={axis.key} label={axis.label} value={mechanics[axis.key]} />
          ))}
        </div>
      )}
    </div>
  );
}
