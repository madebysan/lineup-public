import { useState } from 'react'
import PhotoAvatar from './PhotoAvatar'
import ComedianDetail, { ComedianTitleMeta } from './ComedianDetail'
import { leadDescription } from '../lib/catalogText'
import DataCredit from './DataCredit'

function Introduction({ person }) {
  const [more, setMore] = useState(false)
  const text = leadDescription(person)
  if (!text) return null
  const cut = text.length > 210 ? text.lastIndexOf(' ', 175) : -1
  return (
    <p className="lu-bio">
      {more || cut < 1 ? text : text.slice(0, cut) + '…'}
      {cut > 0 && <>{' '}<button type="button" aria-expanded={more}
        onClick={() => setMore(open => !open)}>{more ? 'Less' : 'Read more'}</button></>}
    </p>
  )
}

export default function ProfileView({
  person, people, ready, error, onRetry, onSelect, onFilterTag,
}) {
  return (
    <article className="lu-profile">
      {person && (
        <header className="lu-profile-header" id="profile-overview">
          <span className="lu-portrait">
            <PhotoAvatar key={person.slug} name={person.name} slug={person.slug}
              tmdbProfilePath={person.tmdb_profile_path} size={180} loading="eager" />
          </span>
          <div>
            <h1 className="lu-profile-name" tabIndex={-1}>{person.name}</h1>
            <div className="lu-meta"><ComedianTitleMeta comedian={person} /></div>
            {person.place_of_birth && <p className="lu-place">{person.place_of_birth}</p>}
          </div>
        </header>
      )}
      {ready ? (
        <>
          <Introduction person={person} />
          <ComedianDetail
            comedian={person} comedians={people} onSelectComedian={onSelect}
            onFilterTag={onFilterTag} recommendationsPlacement="top" hasIntroduction
          />
          <DataCredit />
        </>
      ) : error ? (
        <div className="catalog-message" role="alert">
          <p>Couldn’t load this profile.</p>
          <button type="button" onClick={onRetry}>Retry profile</button>
        </div>
      ) : (
        <p className="lu-bio" role="status">Loading profile…</p>
      )}
    </article>
  )
}
