import { useState } from 'react';
import { Lightbulb, Star } from 'lucide-react';
import { SectionLabel } from './profileUi';

function SpecialCard({ special }) {
  const [open, setOpen] = useState(false);
  const tmdbUrl = special.tmdb_id ? `https://www.themoviedb.org/movie/${special.tmdb_id}` : '';
  const hasDetail =
    special.taste_note ||
    special.blurb ||
    special.reviews?.length > 0 ||
    special.mood_tags?.length > 0;
  const rating = special.imdb_score || special.vote_average;

  return (
    <div
      className="profile-special-card"
      style={{
        border: '1px solid var(--dd-border-subtle)',
        borderRadius: 'var(--lineup-radius-md)',
        background: 'var(--dd-surface-alt)',
        overflow: 'hidden',
      }}
    >
      <div
        className="profile-special-summary"
        onClick={() => hasDetail && setOpen((o) => !o)}
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
          padding: '10px 12px',
          cursor: hasDetail ? 'pointer' : 'default',
        }}
      >
        {special.poster_path && (
          <img
            className="profile-special-poster"
            src={`https://image.tmdb.org/t/p/w154${special.poster_path}`}
            alt={special.title}
            width={64}
            height={96}
            style={{ width: 64, height: 96, objectFit: 'cover', borderRadius: 'var(--lineup-radius-sm)', flexShrink: 0 }}
            loading="lazy"
            decoding="async"
          />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--lineup-font-primary)',
              fontSize: 14,
              fontWeight: 600,
              color: 'var(--dd-ink)',
              marginBottom: 3,
            }}
          >
            {special.title}
          </div>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              flexWrap: 'wrap',
              fontFamily: 'var(--lineup-font-metadata)',
              fontSize: 11,
              color: 'var(--dd-muted)',
              marginBottom: special.blurb || special.overview ? 6 : 0,
            }}
          >
            {special.year && <span>{special.year}</span>}
            {special.runtime && <span>{special.runtime}m</span>}
            {rating && special.imdb_score ? (
              <span style={{ color: 'var(--dd-rating)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <Star size={11} fill="var(--dd-rating)" strokeWidth={0} /> {special.imdb_score} IMDb
              </span>
            ) : (
              rating &&
              special.vote_count > 10 && (
                <span style={{ color: 'var(--dd-rating)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Star size={11} fill="var(--dd-rating)" strokeWidth={0} /> {special.vote_average}
                </span>
              )
            )}
            {special.roles?.includes('writer') && <span style={{ color: 'var(--dd-primary)' }}>wrote</span>}
            {tmdbUrl && (
              <a
                href={tmdbUrl}
                target="_blank"
                rel="noreferrer"
                onClick={(event) => event.stopPropagation()}
                style={{
                  color: 'var(--dd-primary)',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                TMDB
              </a>
            )}
            {hasDetail && <span style={{ color: 'var(--dd-primary)' }}>{open ? '− less' : '+ more'}</span>}
          </div>
          {(special.blurb || special.overview) && (
            <p
              style={{
                fontFamily: 'var(--lineup-font-primary)',
                fontSize: 12,
                color: 'var(--dd-ink-secondary)',
                lineHeight: 1.5,
                margin: 0,
                ...(open
                  ? {}
                  : {
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }),
              }}
            >
              {special.blurb || special.overview}
            </p>
          )}
        </div>
      </div>

      {open && hasDetail && (
        <div className="profile-special-detail" style={{ padding: '0 12px 12px', borderTop: '1px solid var(--dd-border-subtle)', marginTop: 2 }}>
          {special.taste_note && (
            <p
              style={{
                fontFamily: 'var(--lineup-font-primary)',
                fontSize: 12.5,
                color: 'var(--dd-primary)',
                lineHeight: 1.5,
                margin: '10px 0 0',
                fontStyle: 'italic',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 6,
              }}
            >
              <Lightbulb size={13} style={{ flexShrink: 0, marginTop: 2 }} /> {special.taste_note}
            </p>
          )}
          {special.mood_tags?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 10 }}>
              {special.mood_tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontFamily: 'var(--lineup-font-metadata)',
                    fontSize: 10,
                    padding: '2px 7px',
                    borderRadius: 'var(--lineup-radius-sm)',
                    background: 'var(--dd-bg)',
                    border: '1px solid var(--dd-border)',
                    color: 'var(--dd-ink-secondary)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          {special.reviews?.length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {special.reviews.map((review, index) => (
                <div key={index} style={{ borderLeft: '2px solid var(--dd-border)', paddingLeft: 10 }}>
                  <p
                    style={{
                      fontFamily: 'var(--lineup-font-primary)',
                      fontSize: 12.5,
                      color: 'var(--dd-ink)',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    "{review.quote}"
                  </p>
                  <div
                    style={{
                      fontFamily: 'var(--lineup-font-metadata)',
                      fontSize: 10,
                      color: 'var(--dd-muted)',
                      marginTop: 3,
                    }}
                  >
                    {review.site || review.reviewer}
                    {review.score ? ` · ${review.score}` : ''}
                    {review.top_critic ? ' · top critic' : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SpecialsSection({ specials }) {
  if (!specials?.length) return null;

  return (
    <div>
      <SectionLabel>Specials ({specials.length})</SectionLabel>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {specials.map((special, index) => (
          <SpecialCard key={special.tmdb_id || index} special={special} />
        ))}
      </div>
    </div>
  );
}
