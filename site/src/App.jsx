import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'
import LoadBoundary from './components/LoadBoundary'

const ComedianPage = lazy(() => import('./pages/ComedianPage'))
const GraphPage = lazy(() => import('./pages/GraphPage'))

function pageFailed(message, retryLabel) {
  return (
    <main className="catalog-message full-page" role="alert">
      <p>{message}</p>
      <button type="button" onClick={() => window.location.reload()}>{retryLabel}</button>
    </main>
  )
}

const directoryPage = (
  <LoadBoundary key="directory" fallback={pageFailed('Couldn’t load the directory.', 'Retry directory')}>
    <GraphPage />
  </LoadBoundary>
)
const profilePage = (
  <LoadBoundary key="profile" fallback={pageFailed('Couldn’t load this profile.', 'Retry profile')}>
    <ComedianPage />
  </LoadBoundary>
)

function PageLoading() {
  return (
    <div
      className="lineup-loading-state"
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        fontFamily: 'var(--lineup-font-primary)',
        color: 'var(--dd-muted)',
        fontSize: 14,
      }}
    >
      <span>Loading...</span>
    </div>
  )
}

export default function App() {
  return (
    <>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={directoryPage} />
          <Route path="/browse" element={<Navigate to="/" replace />} />
          <Route path="/discover" element={<Navigate to="/" replace />} />
          <Route path="/taste" element={<Navigate to="/" replace />} />
          <Route path="/graph" element={directoryPage} />
          <Route path="/comedian/:slug" element={profilePage} />
          <Route path="/about" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
