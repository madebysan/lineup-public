import { useState } from 'react';
import { BookOpen, ChevronRight, Film, Mic, MonitorPlay, Play, Podcast, Sparkles } from 'lucide-react';

const EVIDENCE_META = {
  standup_special: { Icon: Mic, text: 'Standup special' },
  tmdb_identity: { Icon: Film, text: 'TMDB identity' },
  wikidata_identity: { Icon: BookOpen, text: 'Wikidata' },
  wikipedia_summary: { Icon: BookOpen, text: 'Wikipedia' },
  youtube_channel: { Icon: MonitorPlay, text: 'YouTube channel' },
  podcast_show_candidate: { Icon: Podcast, text: 'Podcast' },
  manual_seed: { Icon: Sparkles, text: 'Manual seed' },
  video_appearance: { Icon: Play, text: 'Video appearance' },
  starter_media_candidate: { Icon: Play, text: 'Starter media' },
};

function EvidenceIcon({ type }) {
  const Meta = EVIDENCE_META[type];
  return Meta ? <Meta.Icon size={12} /> : null;
}

export function ProvenanceSection({ evidence }) {
  const [open, setOpen] = useState(false);
  if (!evidence?.length) return null;

  const groups = {};
  for (const item of evidence) (groups[item.type] ||= []).push(item);

  return (
    <div style={{ marginTop: 28, borderTop: '1px solid var(--dd-border-subtle)', paddingTop: 16 }}>
      <button
        onClick={() => setOpen((value) => !value)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontFamily: 'var(--lineup-font-metadata)',
          fontSize: 10,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--dd-muted)',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            transition: 'transform 150ms',
            transform: open ? 'rotate(90deg)' : 'none',
          }}
        >
          <ChevronRight size={12} />
        </span>
        Sources ({evidence.length})
      </button>
      {open && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Object.entries(groups).map(([type, items]) => (
            <div key={type}>
              <div
                style={{
                  fontFamily: 'var(--lineup-font-metadata)',
                  fontSize: 10,
                  color: 'var(--dd-muted)',
                  marginBottom: 5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <EvidenceIcon type={type} />
                {(EVIDENCE_META[type]?.text || type)} ({items.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {items.slice(0, 5).map((item, index) => (
                  <div
                    key={index}
                    style={{
                      fontFamily: 'var(--lineup-font-primary)',
                      fontSize: 12,
                      color: 'var(--dd-ink-secondary)',
                    }}
                  >
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: 'var(--dd-ink-secondary)',
                          textDecoration: 'underline',
                          textUnderlineOffset: 2,
                        }}
                      >
                        {item.title || item.source}
                      </a>
                    ) : (
                      <span>{item.title || item.source}</span>
                    )}
                    {item.role && <span style={{ color: 'var(--dd-muted)', fontSize: 11 }}> · {item.role}</span>}
                  </div>
                ))}
                {items.length > 5 && (
                  <div
                    style={{
                      fontFamily: 'var(--lineup-font-primary)',
                      fontSize: 11,
                      color: 'var(--dd-muted)',
                    }}
                  >
                    +{items.length - 5} more
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
