import { lazy, Suspense } from 'react'
import { Navigate, Routes, Route } from 'react-router-dom'

const ComedianPage = lazy(() => import('./pages/ComedianPage'))
const GraphPage = lazy(() => import('./pages/GraphPage'))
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
          <Route path="/" element={<GraphPage />} />
          <Route path="/browse" element={<Navigate to="/" replace />} />
          <Route path="/discover" element={<Navigate to="/" replace />} />
          <Route path="/taste" element={<Navigate to="/" replace />} />
          <Route path="/graph" element={<GraphPage />} />
          <Route path="/comedian/:slug" element={<ComedianPage />} />
          <Route path="/about" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
