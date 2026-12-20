import { ArrowLeft, CircleHelp, Shuffle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function LineupBar({
  onHelp, onRandom, canShuffle, onBack, direct,
}) {
  const back = <><ArrowLeft size={19} aria-hidden /> Directory</>
  return (
    <header className="lu-mast">
      {direct ? (
        <Link to="/" className="lu-back">{back}</Link>
      ) : onBack ? (
        <button className="lu-back" type="button" onClick={onBack} aria-label="Close profile">{back}</button>
      ) : (
        <Link to="/" aria-label="Lineup home" className="lu-brand">
          <img src="/brand/lineup.svg" alt="" width="327" height="123" />
        </Link>
      )}
      <div className="lu-utilities">
        {onRandom && (
          <button className="lu-icon" type="button" aria-label="Open a random comedian profile"
            title="Surprise me" disabled={!canShuffle} onClick={onRandom}>
            <Shuffle size={18} aria-hidden />
          </button>
        )}
        {onHelp && (
          <button className="lu-icon" type="button" aria-label="How it works" title="How it works" onClick={onHelp}>
            <CircleHelp size={18} aria-hidden />
          </button>
        )}
        {direct && <img className="lu-small-brand" src="/brand/lineup.svg" alt="Lineup" width="327" height="123" />}
      </div>
    </header>
  )
}
