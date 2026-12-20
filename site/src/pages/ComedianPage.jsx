import { useParams, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import LineupBar from '../components/LineupBar'
import ProfileView from '../components/ProfileView'
import { shortDescription } from '../lib/catalogText'
import { loadComedianIndex, loadComedianProfile } from '../data/loadCatalog'

export default function ComedianPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const [comedians, setComedians] = useState([])
  const [profileState, setProfileState] = useState({
    slug: '',
    status: 'loading',
    comedian: null,
  })

  useEffect(() => {
    let alive = true

    Promise.all([loadComedianIndex(), loadComedianProfile(slug)])
      .then(([rows, profile]) => {
        if (!alive) return
        setComedians(rows)
        setProfileState({
          slug,
          status: 'ready',
          comedian: profile,
        })
      })
      .catch(() => {
        if (alive) {
          setProfileState({
            slug,
            status: 'error',
            comedian: null,
          })
        }
      })
    return () => { alive = false }
  }, [slug, attempt])

  const hasCurrentProfileState = profileState.slug === slug
  const dataStatus = hasCurrentProfileState ? profileState.status : 'loading'
  const comedian = hasCurrentProfileState ? profileState.comedian : null

  useEffect(() => {
    const description = document.querySelector('meta[name="description"]')
    const original = description?.content
    if (comedian) {
      document.title = `${comedian.name} · Lineup`
      const desc = shortDescription(comedian)
      description?.setAttribute('content', desc.slice(0, 160))
      window.scrollTo(0, 0)
    }
    return () => {
      document.title = 'Lineup · Find comedians by taste'
      if (original) description.content = original
    }
  }, [comedian])

  return (
    <main className="lu-standalone">
      <LineupBar direct />
      <ProfileView key={slug}
        person={comedian} people={comedians}
        ready={dataStatus === 'ready'} error={dataStatus === 'error'}
        onRetry={() => {
          setProfileState({ slug, status: 'loading', comedian: null })
          setAttempt(value => value + 1)
        }}
        onSelect={person => navigate('/comedian/' + person.slug)}
        onFilterTag={tag => navigate('/?tag=' + encodeURIComponent(tag))}
      />
    </main>
  )
}
