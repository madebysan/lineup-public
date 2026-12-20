import PhotoAvatar from '../PhotoAvatar';
import { leadDescription } from '../../lib/catalogText';

// One opening paragraph: the specific style read, else the plain description.
export function ProfileHero({ comedian, showPhoto = true }) {
  const lead = leadDescription(comedian);

  return (
    <div style={{ display: 'grid', gap: showPhoto ? 14 : 0, marginBottom: 16 }}>
      {showPhoto && (
        <div>
          <PhotoAvatar
            slug={comedian.slug}
            name={comedian.name}
            tmdbProfilePath={comedian.tmdb_profile_path}
            size={88}
          />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        {comedian.place_of_birth && (
          <div
            style={{
              fontFamily: 'var(--lineup-font-metadata)',
              fontSize: 11,
              color: 'var(--dd-muted)',
              marginBottom: 6,
            }}
          >
            {comedian.place_of_birth}
          </div>
        )}
        {lead && (
          <p
            style={{
              fontFamily: 'var(--lineup-font-primary)',
              fontSize: 14,
              color: 'var(--dd-ink)',
              lineHeight: 1.65,
              margin: 0,
            }}
          >
            {lead}
          </p>
        )}
      </div>
    </div>
  );
}
