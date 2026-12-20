import { SectionLabel, TagButton } from './profileUi';

function MaterialList({ topics }) {
  const cleanTopics = (topics || []).filter(Boolean).slice(0, 6);
  if (cleanTopics.length === 0) return null;

  return (
    <div style={{ marginTop: 14 }}>
      <SectionLabel style={{ marginTop: 0, marginBottom: 8 }}>Material</SectionLabel>
      <ul
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        {cleanTopics.map((topic) => (
          <li
            key={topic}
            style={{
              fontFamily: 'var(--lineup-font-primary)',
              fontSize: 13,
              lineHeight: 1.45,
              color: 'var(--dd-ink-secondary)',
              paddingLeft: 12,
              borderLeft: '2px solid var(--dd-border-subtle)',
            }}
          >
            {topic}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Persona and delivery tags read as one style vocabulary, so they share one row.
export function StyleSection({ comedian, onFilterTag }) {
  const styleTags = [...new Set([...(comedian.persona || []), ...(comedian.delivery || [])])];

  return (
    <>
      {styleTags.length > 0 && (
        <div>
          <SectionLabel>Style</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {styleTags.map((tag) => (
              <TagButton
                key={tag}
                label={tag}
                onClick={onFilterTag ? () => onFilterTag(tag) : undefined}
              />
            ))}
          </div>
        </div>
      )}

      <MaterialList topics={comedian.topics} />
    </>
  );
}
