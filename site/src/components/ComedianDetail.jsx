import { useMemo } from 'react';
import {
  AtSign, BookOpen, Camera, Film, Globe, MonitorPlay,
} from 'lucide-react';
import EdgeBadge from './EdgeBadge';
import CategoryBadge from './CategoryBadge';
import { EvidenceSection } from './profile/EvidenceSection';
import { MechanicsSection } from './profile/MechanicsSection';
import { ProfileHero } from './profile/ProfileHero';
import { ProvenanceSection } from './profile/ProvenanceSection';
import { SectionLabel } from './profile/profileUi';
import { SimilarSection } from './profile/SimilarSection';
import { SpecialsSection } from './profile/SpecialsSection';
import { StyleSection } from './profile/StyleSection';
import { WatchRail } from './profile/WatchRail';

const LINK_ICONS = {
  imdb: Film,
  wikipedia: BookOpen,
  official_site: Globe,
  instagram: Camera,
  twitter: AtSign,
  youtube: MonitorPlay,
  wikidata: null,
  tmdb: null,
};


function ExternalLinks({ links }) {
  if (links.length === 0) return null;

  return (
    <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
      {links.map((link, index) => {
        const Icon = LINK_ICONS[link.platform];
        return (
          <a
            className="profile-external-link"
            key={`${link.platform}-${link.url || index}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontFamily: 'var(--lineup-font-primary)',
              fontSize: 12,
              color: 'var(--dd-ink)',
              border: '1px solid var(--dd-border)',
              borderRadius: 'var(--lineup-radius-sm)',
              padding: '4px 10px',
              textDecoration: 'none',
            }}
          >
            {Icon ? <Icon size={13} /> : null} {link.label}
          </a>
        );
      })}
    </div>
  );
}

function sentenceCase(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const capitalized = `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function TextBulletList({ items }) {
  if (!items?.length) return null;

  return (
    <ul
      style={{
        margin: 0,
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        listStyle: 'none',
      }}
    >
      {items.map((item) => (
        <li
          key={item}
          style={{
            display: 'grid',
            gridTemplateColumns: '8px minmax(0, 1fr)',
            gap: 9,
            alignItems: 'start',
            fontFamily: 'var(--lineup-font-primary)',
            fontSize: 13,
            color: 'var(--dd-ink)',
            lineHeight: 1.55,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 5,
              height: 5,
              borderRadius: 999,
              background: 'var(--dd-muted)',
              marginTop: 8,
            }}
          />
          <span>{sentenceCase(item)}</span>
        </li>
      ))}
    </ul>
  );
}

// Plain section like the rest of the profile; the items describe audiences, hence the label.
function AudienceFitSection({ items }) {
  if (!items?.length) return null;

  return (
    <div style={{ marginTop: 28 }}>
      <SectionLabel>Lands best with</SectionLabel>
      <TextBulletList items={items} />
    </div>
  );
}

function ProfileSectionAnchor({ id, children }) {
  return (
    <section id={id} className="profile-section-anchor">
      {children}
    </section>
  );
}

export default function ComedianDetail({
  comedian,
  comedians = [],
  onSelectComedian,
  onFilterTag,
  recommendationsPlacement = 'default',
  showOverviewPhoto = true,
  hasIntroduction = false,
}) {
  const bySlug = useMemo(() => Object.fromEntries(comedians.map((item) => [item.slug, item])), [comedians]);
  const links = (comedian.links || []).filter((link) => LINK_ICONS[link.platform] !== null && link.url);
  const showRecommendationsAtTop = recommendationsPlacement === 'top';

  return (
    <div>
      {!hasIntroduction && (
        <ProfileSectionAnchor id="profile-overview">
          <ProfileHero comedian={comedian} showPhoto={showOverviewPhoto} />
        </ProfileSectionAnchor>
      )}
      {showRecommendationsAtTop && (
        <ProfileSectionAnchor id="profile-similar">
          <SimilarSection comedian={comedian} bySlug={bySlug} onSelectComedian={onSelectComedian} />
        </ProfileSectionAnchor>
      )}
      <ProfileSectionAnchor id="profile-watch">
        <WatchRail comedian={comedian} />
      </ProfileSectionAnchor>
      <ExternalLinks links={links} />
      <ProfileSectionAnchor id="profile-specials">
        <SpecialsSection specials={comedian.specials} />
      </ProfileSectionAnchor>
      <ProfileSectionAnchor id="profile-style">
        <StyleSection comedian={comedian} onFilterTag={onFilterTag} />
      </ProfileSectionAnchor>
      <ProfileSectionAnchor id="profile-mechanics">
        <MechanicsSection mechanics={comedian.joke_mechanics} />
      </ProfileSectionAnchor>
      <ProfileSectionAnchor id="profile-evidence">
        <EvidenceSection evidence={comedian.style_evidence} />
      </ProfileSectionAnchor>
      <ProfileSectionAnchor id="profile-fit">
        <AudienceFitSection items={comedian.audience_fit} />
      </ProfileSectionAnchor>
      {!showRecommendationsAtTop && (
        <ProfileSectionAnchor id="profile-similar">
          <SimilarSection comedian={comedian} bySlug={bySlug} onSelectComedian={onSelectComedian} />
        </ProfileSectionAnchor>
      )}
      <ProfileSectionAnchor id="profile-sources">
        <ProvenanceSection evidence={comedian.evidence} />
      </ProfileSectionAnchor>
    </div>
  );
}

export function ComedianTitleMeta({ comedian }) {
  const formatYearsLabel = (value) => String(value || '').trim().replace(/(\d{4})-(?=(?:\d{4}|present)\b)/gi, '$1–');

  const activeYears = (value) => {
    const label = formatYearsLabel(value.active_years_label);
    if (label) return label;
    if (value.first_year && value.last_year && value.first_year !== value.last_year) {
      return `${value.first_year}–${value.last_year}`;
    }
    if (value.first_year) return `Since ${value.first_year}`;
    return null;
  };
  const activeYearsLabel = activeYears(comedian);

  return (
    <>
      <CategoryBadge category={comedian.primary_category} />
      <EdgeBadge edge={comedian.edge} />
      {activeYearsLabel && (
        <span style={{ fontFamily: 'var(--lineup-font-metadata)', fontSize: 11, color: 'var(--dd-muted)' }}>
          {activeYearsLabel}
        </span>
      )}
    </>
  );
}
