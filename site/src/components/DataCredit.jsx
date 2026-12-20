// TMDB's API terms require this notice wherever its data or images are shown.
export default function DataCredit({ className = '' }) {
  return (
    <p className={`data-credit ${className}`.trim()}>
      Photos and film data from{' '}
      <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
        <img className="lu-data-logo" src="/brand/tmdb.svg" width="74" height="10" alt="TMDB" />
      </a>
      . This product uses the TMDB API but is not endorsed or certified by TMDB.
    </p>
  )
}
