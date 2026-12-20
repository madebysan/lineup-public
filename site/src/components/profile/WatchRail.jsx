import { useState } from 'react';
import { MonitorPlay, Play, Podcast } from 'lucide-react';
import { SectionLabel } from './profileUi';

function youtubeSearchUrl(name, suffix = 'stand up') {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' ' + suffix)}`;
}

const KIND_LABEL = { clip: 'Clip', trailer: 'Trailer', teaser: 'Teaser', featurette: 'Featurette' };

function VideoPlayer({ videos }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const video = videos[active];
  if (!video) return null;

  return (
    <div style={{ marginBottom: 4 }}>
      <div
        className="profile-video-frame"
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: 'var(--lineup-radius-md)',
          overflow: 'hidden',
          background: '#000',
        }}
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0`}
            title={video.name}
            allow="autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
          />
        ) : (
          <button
            className="profile-video-play"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${video.name}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              border: 0,
              padding: 0,
              cursor: 'pointer',
              background: '#000',
            }}
          >
            <img
              src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
              alt={video.name}
              loading="lazy"
              decoding="async"
              style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
            />
            <span
              className="profile-video-play-icon"
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%,-50%)',
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'var(--dd-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--dd-primary-ink)',
                paddingLeft: 3,
              }}
            >
              <Play size={24} fill="var(--dd-primary-ink)" />
            </span>
          </button>
        )}
      </div>
      <div style={{ marginTop: 8 }}>
        <span
          className="profile-video-title"
          style={{
            display: 'block',
            fontFamily: 'var(--lineup-font-primary)',
            fontSize: 12,
            color: 'var(--dd-muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            width: '100%',
          }}
        >
          {video.name}
        </span>
        {videos.length > 1 &&
          <div className="profile-video-selector-row" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
            {videos.map((v, i) => (
              <button
                className={`profile-video-selector${i === active ? ' is-active' : ''}`}
                key={v.key}
                onClick={() => {
                  setActive(i);
                  setPlaying(false);
                }}
                aria-pressed={i === active}
                style={{
                  fontFamily: 'var(--lineup-font-metadata)',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  padding: '3px 8px',
                  borderRadius: 'var(--lineup-radius-sm)',
                  cursor: 'pointer',
                  border: `1px solid ${i === active ? 'color-mix(in srgb, var(--dd-primary) 26%, var(--dd-border))' : 'var(--dd-border)'}`,
                  background: i === active ? 'var(--dd-primary-container)' : 'var(--dd-bg)',
                  color: i === active ? 'var(--dd-accent-text)' : 'var(--dd-ink-secondary)',
                }}
              >
                {KIND_LABEL[v.kind] || 'Video'}{' '}
                {videos.filter((x) => x.kind === v.kind).length > 1 ? i + 1 : ''}
              </button>
            ))}
          </div>
        }
      </div>
    </div>
  );
}

export function WatchRail({ comedian }) {
  const entries = [];
  for (const ch of comedian.channels || []) {
    if (ch.platform === 'youtube') {
      entries.push({ key: 'yt-' + ch.url, Icon: MonitorPlay, label: 'YouTube channel', url: ch.url, accent: 'var(--dd-primary)' });
    } else if (ch.platform === 'podcast') {
      entries.push({ key: 'pod-' + ch.url, Icon: Podcast, label: ch.title || 'Podcast', url: ch.url, accent: 'var(--lineup-teal)' });
    }
  }
  for (const m of comedian.starter_media || []) {
    if (!m.url) continue;
    const t = (m.type || '').toLowerCase();
    if (t === 'podcast') {
      entries.push({ key: 'sm-' + m.url, Icon: Podcast, label: m.title || 'Podcast', url: m.url, accent: 'var(--lineup-teal)' });
    } else if (t === 'youtube') {
      entries.push({ key: 'sm-' + m.url, Icon: MonitorPlay, label: m.title || 'YouTube', url: m.url, accent: 'var(--dd-primary)' });
    }
  }
  entries.push({
    key: 'yt-search',
    Icon: Play,
    label: 'More clips',
    ariaLabel: `Search YouTube for more ${comedian.name} clips`,
    url: youtubeSearchUrl(comedian.name),
    accent: 'var(--dd-primary)',
    search: true,
  });
  const seen = new Set();
  const deduped = entries
    .filter((entry) => {
      if (seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    })
    .slice(0, 4);

  const hasVideo = comedian.videos?.length > 0;

  return (
    <div>
      <SectionLabel>First watch</SectionLabel>
      <div style={{ marginBottom: 4 }}>
        {hasVideo && <VideoPlayer videos={comedian.videos} />}
        <div className="profile-watch-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: hasVideo ? 10 : 0 }}>
          {deduped.map((entry) => (
            <a
              className={`profile-watch-link${entry.search ? ' is-secondary' : ''}`}
              key={entry.key}
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={entry.ariaLabel || entry.label}
              title={entry.ariaLabel || entry.label}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--profile-watch-link-gap, 6px)',
                fontFamily: 'var(--lineup-font-primary)',
                fontSize: 'var(--profile-watch-link-font-size, 13px)',
                fontWeight: 600,
                color: entry.search ? 'var(--dd-ink-secondary)' : 'var(--dd-bg)',
                background: entry.search ? 'var(--dd-bg)' : entry.accent,
                border: entry.search ? '1px solid var(--dd-border)' : '1px solid transparent',
                borderRadius: 'var(--lineup-radius-md)',
                padding: 'var(--profile-watch-link-padding, 7px 13px)',
                boxShadow: entry.search ? 'none' : undefined,
                textDecoration: 'none',
                opacity: 1,
              }}
            >
              <entry.Icon size={14} /> {entry.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
