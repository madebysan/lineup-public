import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { Network, Orbit, RotateCcw, SearchX } from 'lucide-react'
import ConnectionMap from '../components/ConnectionMap'
import LineupBar from '../components/LineupBar'
import LoadBoundary from '../components/LoadBoundary'
import ProfileView from '../components/ProfileView'
import PhotoAvatar from '../components/PhotoAvatar'
import DirectoryFiltersSheet from '../components/DirectoryFiltersSheet'
import { CATEGORY_FILTERS } from '../components/CategoryBadge'
import WelcomeModal from '../components/WelcomeModal'
import DirectoryFilterControls from '../components/DirectoryFilterControls'
import { loadBrowseComedians, loadGraph } from '../data/loadCatalog'
import { MOOD_FILTERS } from '../data/moodFilters'
import {
  DEFAULT_TASTE_TARGET,
  isDefaultTasteTarget,
  matchTasteScore,
  readTasteVector,
} from '../data/tasteFilters'
import { useCatalogFilters } from '../hooks/useCatalogFilters'
import { useDirectoryReturn } from '../hooks/useDirectoryReturn'
import { useSelectedComedian } from '../hooks/useSelectedComedian'
import { reloadWhenOnline } from '../lib/reloadPage'

const DEFAULT_MAP_ZOOM_FACTOR = 1.2
const DEFAULT_GRAPH_SORT = 'featured'
const COMPACT_GRAPH_QUERY = '(max-width: 1040px)'

const D3ForceCanvas = lazy(() => import('../components/D3ForceCanvas'))

const GRAPH_SORT_OPTIONS = [
  { value: DEFAULT_GRAPH_SORT, label: 'Featured' },
  { value: 'specials', label: 'Most specials' },
  { value: 'clips', label: 'Most clips' },
  { value: 'latest', label: 'Latest special' },
  { value: 'az', label: 'A-Z' },
]

const GRAPH_SORT_VALUES = new Set(GRAPH_SORT_OPTIONS.map((option) => option.value))

function readGraphSortMode(value) {
  return GRAPH_SORT_VALUES.has(value) ? value : DEFAULT_GRAPH_SORT
}

function getInitialFitRequest() {
  return {
    kind: 'map',
    version: 0,
    zoomFactor: DEFAULT_MAP_ZOOM_FACTOR,
    centerOffsetY: 0,
  }
}

function compareByName(left, right) {
  return left.name.localeCompare(right.name)
}

function getSpecialCount(comedian) {
  return comedian.specials?.length || 0
}

function getVideoCount(comedian) {
  return comedian.videos?.length || 0
}

function getLatestSpecialYear(comedian) {
  return Number.isFinite(comedian.last_year) ? comedian.last_year : Number.NEGATIVE_INFINITY
}

function categoryLabel(value) {
  const label = CATEGORY_FILTERS.find((filter) => filter.value === value)?.label
  if (label) return label
  const text = String(value || '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function sortPanelList(panelItems, sortMode) {
  if (sortMode === DEFAULT_GRAPH_SORT) return panelItems

  const sortedItems = [...panelItems]
  sortedItems.sort((leftItem, rightItem) => {
    const left = leftItem.comedian
    const right = rightItem.comedian

    if (sortMode === 'specials') {
      return getSpecialCount(right) - getSpecialCount(left)
        || getVideoCount(right) - getVideoCount(left)
        || compareByName(left, right)
    }

    if (sortMode === 'clips') {
      return getVideoCount(right) - getVideoCount(left)
        || getSpecialCount(right) - getSpecialCount(left)
        || compareByName(left, right)
    }

    if (sortMode === 'latest') {
      return getLatestSpecialYear(right) - getLatestSpecialYear(left)
        || getSpecialCount(right) - getSpecialCount(left)
        || compareByName(left, right)
    }

    if (sortMode === 'az') {
      return compareByName(left, right)
    }

    return 0
  })
  return sortedItems
}

function ComedianListRow({ comedian, tasteScore, onHover, onSelect }) {
  const { slug, name } = comedian
  const tags = comedian.mood_tags?.slice(0, 2).join(' · ') || categoryLabel(comedian.primary_category)
  const match = tasteScore !== null ? Math.round(tasteScore * 100) + '% match' : ''
  return (
    <article className="lu-tile">
      <button className="graph-list-row-open" data-directory-slug={slug} type="button"
        title={tags} aria-label={'Open ' + name} onClick={(event) => onSelect(slug, event.currentTarget)}
        onMouseEnter={() => onHover?.(slug)} onMouseLeave={() => onHover?.(null)}
        onFocus={() => onHover?.(slug)} onBlur={() => onHover?.(null)}>
        <span className="lu-portrait">
          <PhotoAvatar slug={slug} name={name} tmdbProfilePath={comedian.tmdb_profile_path} size={180} />
        </span>
        <span className="lu-name">{name}</span>
        {match && <span className="lu-caption">{match}</span>}
      </button>
    </article>
  )
}

function MapError({ onRetry }) {
  return (
    <>
      <p>Couldn’t load the map. You can still use the directory.</p>
      <button type="button" onClick={onRetry}>Retry map</button>
    </>
  )
}

export default function GraphPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigationType = useNavigationType()
  const seenLocation = useRef(location.key)
  const selectedParam = searchParams.get('c') || ''
  const [comedians, setComedians] = useState([])
  const [graph, setGraph] = useState(null)
  const [dataStatus, setDataStatus] = useState('loading')
  const [graphError, setGraphError] = useState(false)
  const [directoryAttempt, setDirectoryAttempt] = useState(0)
  const [graphAttempt, setGraphAttempt] = useState(0)
  const [query, setQuery] = useState(() => searchParams.get('q') || '')
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get('category') || 'all')
  const [tagFilter, setTagFilter] = useState(() => searchParams.get('tag') || '')
  const [activeMood, setActiveMood] = useState(() => searchParams.get('mood') || '')
  const [activeCluster, setActiveCluster] = useState(() => searchParams.get('cluster') || '')
  const [sortMode, setSortMode] = useState(() => readGraphSortMode(searchParams.get('sort')))
  const [tasteTarget, setTasteTarget] = useState(DEFAULT_TASTE_TARGET)
  const [isFiltersOpen, setFiltersOpen] = useState(false)
  const closeFilters = useCallback(() => setFiltersOpen(false), [])
  const [isWelcomeOpen, setWelcomeOpen] = useState(false)
  const [fullMap, setFullMap] = useState(true)
  const [hover, setHover] = useState(null)
  // State, not a ref: the map area mounts after both data files load, in either order,
  // and the size observer must attach whenever it appears.
  const [graphWrap, setGraphWrap] = useState(null)
  const panelBodyRef = useRef()
  const [dims, setDims] = useState({ width: 0, height: 0 })
  const [fitRequest, setFitRequest] = useState(getInitialFitRequest)
  const [isCompactGraphLayout, setCompactGraphLayout] = useState(() => window.matchMedia(COMPACT_GRAPH_QUERY).matches)

  const dismissWelcome = useCallback(() => setWelcomeOpen(false), [])

  useEffect(() => {
    let alive = true
    loadBrowseComedians()
      .then((comedianRows) => {
        if (!alive) return
        setComedians(comedianRows)
        setDataStatus('ready')
      })
      .catch(() => {
        if (alive) setDataStatus('error')
      })
    return () => {
      alive = false
    }
  }, [directoryAttempt])

  useEffect(() => {
    if (isCompactGraphLayout || graph || !fullMap) return undefined

    let alive = true
    loadGraph()
      .then((graphData) => {
        if (!alive) return
        setGraph(graphData)
      })
      .catch(() => {
        if (alive) setGraphError(true)
      })

    return () => {
      alive = false
    }
  }, [graph, graphAttempt, isCompactGraphLayout, fullMap])

  const {
    selectedSlug: selected,
    selectedSummary,
    selectedProfile: selectedComedian,
    detailStatus: profileStatus,
    retryProfile,
    selectComedian,
    clearSelectedComedian,
  } = useSelectedComedian({
    selectedSlug: selectedParam,
    summaries: comedians,
  })

  const graphData = useMemo(() => ({
    nodes: graph?.nodes.map((node) => ({ ...node })) || [],
    links: graph?.links.map((link) => ({ ...link })) || [],
  }), [graph])

  const filteredBySearch = useCatalogFilters({
    comedians,
    mode: 'graph',
    query,
    category: categoryFilter,
    tag: tagFilter,
    mood: activeMood,
  })
  const filteredByGraphControls = useCatalogFilters({
    comedians,
    mode: 'graph',
    query: '',
    mood: activeMood,
  })
  const hasTasteFilter = !isDefaultTasteTarget(tasteTarget)
  const tasteFilterCount = Object.entries(DEFAULT_TASTE_TARGET)
    .filter(([axisKey, defaultValue]) => tasteTarget[axisKey] !== defaultValue).length
  const clusterSlugs = useMemo(() => {
    if (!activeCluster || !graph) return null
    return new Set((graph?.nodes || []).filter((node) => String(node.cluster) === activeCluster).map((node) => node.id))
  }, [activeCluster, graph])
  const filteredComedians = useMemo(() => {
    if (!clusterSlugs) return filteredBySearch
    return filteredBySearch.filter((comedian) => clusterSlugs.has(comedian.slug))
  }, [clusterSlugs, filteredBySearch])
  const graphFilteredComedians = useMemo(() => {
    if (!clusterSlugs) return filteredByGraphControls
    return filteredByGraphControls.filter((comedian) => clusterSlugs.has(comedian.slug))
  }, [clusterSlugs, filteredByGraphControls])
  const graphFilteredSlugs = useMemo(() => new Set(graphFilteredComedians.map((comedian) => comedian.slug)), [graphFilteredComedians])
  const hasGraphFilter = Boolean(activeMood || activeCluster)
  const hasPanelFilter = Boolean(
    query.trim()
    || categoryFilter !== 'all'
    || tagFilter
    || hasGraphFilter
    || hasTasteFilter,
  )
  const unsortedPanelList = useMemo(() => {
    if (!hasTasteFilter) return filteredComedians.map((comedian) => ({ comedian, tasteScore: null }))

    return filteredComedians
      .filter((comedian) => comedian.joke_mechanics)
      .map((comedian) => ({
        comedian,
        tasteScore: matchTasteScore(tasteTarget, readTasteVector(comedian)),
      }))
      .filter(({ tasteScore }) => tasteScore > 0)
      .sort((left, right) => right.tasteScore - left.tasteScore || left.comedian.name.localeCompare(right.comedian.name))
  }, [filteredComedians, hasTasteFilter, tasteTarget])
  const panelList = useMemo(() => sortPanelList(unsortedPanelList, sortMode), [sortMode, unsortedPanelList])

  useLayoutEffect(() => {
    if (!graphWrap) return undefined

    function syncSize() {
      const nextWidth = Math.round(graphWrap.clientWidth)
      const nextHeight = Math.round(graphWrap.clientHeight)
      if (!nextWidth || !nextHeight) return
      setDims((current) => {
        if (current.width === nextWidth && current.height === nextHeight) return current
        return { width: nextWidth, height: nextHeight }
      })
    }

    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(graphWrap)
    window.addEventListener('resize', syncSize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', syncSize)
    }
  }, [graphWrap])

  const buildSearchParams = useCallback(({
    selectedSlug = selected,
    queryValue = query,
    categoryValue = categoryFilter,
    tagValue = tagFilter,
    moodValue = activeMood,
    clusterValue = activeCluster,
    sortValue = sortMode,
  } = {}) => {
    const next = new URLSearchParams()
    if (selectedSlug) next.set('c', selectedSlug)
    if (queryValue) next.set('q', queryValue)
    if (categoryValue !== 'all') next.set('category', categoryValue)
    if (tagValue) next.set('tag', tagValue)
    if (moodValue) next.set('mood', moodValue)
    if (clusterValue) next.set('cluster', clusterValue)
    if (sortValue !== DEFAULT_GRAPH_SORT) next.set('sort', sortValue)
    return next
  }, [activeCluster, activeMood, categoryFilter, query, selected, sortMode, tagFilter])

  // Before paint, so a tag click never flashes the unfiltered list.
  useLayoutEffect(() => {
    if (dataStatus !== 'ready') return
    if (selected !== selectedParam) return
    const next = buildSearchParams()
    const arrived = seenLocation.current !== location.key && navigationType !== 'REPLACE'
    seenLocation.current = location.key
    if (next.toString() === searchParams.toString()) return
    // A new address (tag, quick pick, logo, Back) sets the filters. This page's own
    // writes are all REPLACE and may lag behind typing, so they never do.
    if (arrived) {
      setQuery(searchParams.get('q') || '')
      setCategoryFilter(searchParams.get('category') || 'all')
      setTagFilter(searchParams.get('tag') || '')
      setActiveMood(searchParams.get('mood') || '')
      setActiveCluster(searchParams.get('cluster') || '')
      setSortMode(readGraphSortMode(searchParams.get('sort')))
      return
    }
    setSearchParams(next, { replace: true })
  }, [buildSearchParams, dataStatus, location.key, navigationType, searchParams, selected, selectedParam, setSearchParams])

  const { profileState, closeToDirectory } = useDirectoryReturn({
    selected, ready: dataStatus === 'ready', compact: isCompactGraphLayout, panelRef: panelBodyRef,
  })

  useEffect(() => {
    const mediaQuery = window.matchMedia(COMPACT_GRAPH_QUERY)

    function syncCompactLayout() {
      setCompactGraphLayout(mediaQuery.matches)
    }

    syncCompactLayout()
    mediaQuery.addEventListener('change', syncCompactLayout)

    return () => mediaQuery.removeEventListener('change', syncCompactLayout)
  }, [])

  // A filtered-out row may never fire mouseleave. Its hover belongs only
  // to the list that produced it. Map hover is independent of list filters.
  const hoverNode = useCallback((slug) => setHover(slug ? { slug } : null), [])
  const hoverRow = useCallback((slug) => {
    if (slug || fullMap) setHover(slug ? { slug, list: panelList } : null)
  }, [panelList, fullMap])
  const focus = selected || (hover?.list && hover.list !== panelList ? null : hover?.slug)
  const centerSlug = focus || panelList[0]?.comedian.slug
  const selectedSummaryComedian = selected ? (selectedComedian || selectedSummary) : null

  const requestFit = useCallback((nextFitRequest) => {
    setFitRequest((current) => ({
      ...nextFitRequest,
      version: current.version + 1,
    }))
  }, [])

  const fitMap = useCallback((duration = 500) => {
    requestFit({
      kind: 'map',
      duration,
      padding: 90,
      zoomFactor: DEFAULT_MAP_ZOOM_FACTOR,
      centerOffsetY: 0,
    })
  }, [requestFit])

  const fitSelection = useCallback((slug, duration = 650) => {
    requestFit({
      kind: 'selection',
      slug,
      duration,
      padding: 128,
      zoomFactor: DEFAULT_MAP_ZOOM_FACTOR,
      centerOffsetY: 0,
    })
  }, [requestFit])

  useEffect(() => {
    if (isCompactGraphLayout || !graph || !fullMap) return undefined
    const fitTimer = window.setTimeout(() => {
      if (selected) fitSelection(selected)
      else fitMap(420)
    }, 80)

    return () => window.clearTimeout(fitTimer)
  }, [activeCluster, activeMood, fitMap, fitSelection, fullMap, graph, isCompactGraphLayout, selected])

  function selectNode(slug, button) {
    if (selected === slug) {
      clearSelection()
      return
    }
    selectComedian(slug)
    setHover(null)
    setSearchParams(buildSearchParams({ selectedSlug: slug }), { state: profileState(button) })
  }

  function selectRandomComedian() {
    const randomPool = panelList.map(({ comedian }) => comedian).filter((comedian) => comedian?.slug)
    if (!randomPool.length) return

    const pick = randomPool[Math.floor(Math.random() * randomPool.length)]
    selectNode(pick.slug)
  }

  function clearSelection() {
    clearSelectedComedian()
    setHover(null)
    if (!closeToDirectory()) {
      setSearchParams(buildSearchParams({ selectedSlug: '' }), { replace: true })
    }
  }

  function filterByTag(tag) {
    const nextMood = MOOD_FILTERS.includes(tag) ? tag : ''
    const nextTag = nextMood ? '' : tag
    setHover(null)
    setSearchParams(buildSearchParams({
      selectedSlug: '',
      queryValue: '',
      categoryValue: 'all',
      tagValue: nextTag,
      moodValue: nextMood,
      clusterValue: '',
    }))
  }

  function applyRecipe(recipe) {
    const nextTasteTarget = recipe.taste
      ? { ...DEFAULT_TASTE_TARGET, ...recipe.taste }
      : DEFAULT_TASTE_TARGET

    setHover(null)
    setTasteTarget(nextTasteTarget)
    setSearchParams(buildSearchParams({
      selectedSlug: '',
      queryValue: '',
      categoryValue: recipe.category || 'all',
      tagValue: recipe.tag || '',
      moodValue: recipe.mood || '',
      clusterValue: '',
    }))
  }

  function setTasteAxis(axisKey, value) {
    setTasteTarget((current) => ({ ...current, [axisKey]: value }))
  }

  function resetTasteFilters() {
    setTasteTarget(DEFAULT_TASTE_TARGET)
  }

  function clearFilterChips() {
    setCategoryFilter('all')
    setTagFilter('')
    setActiveMood('')
    setActiveCluster('')
    setTasteTarget(DEFAULT_TASTE_TARGET)
    setSortMode(DEFAULT_GRAPH_SORT)
  }

  function resetDirectoryFilters() {
    clearSelectedComedian()
    setHover(null)
    setQuery('')
    setCategoryFilter('all')
    setTagFilter('')
    setActiveMood('')
    setActiveCluster('')
    setTasteTarget(DEFAULT_TASTE_TARGET)
    setSortMode(DEFAULT_GRAPH_SORT)
    setSearchParams(buildSearchParams({
      selectedSlug: '',
      queryValue: '',
      categoryValue: 'all',
      tagValue: '',
      moodValue: '',
      clusterValue: '',
      sortValue: DEFAULT_GRAPH_SORT,
    }), { replace: true })
  }

  if (dataStatus === 'loading') {
    return (
      <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', fontFamily: 'var(--lineup-font-primary)', color: 'var(--dd-muted)' }}>
        Loading the directory...
      </div>
    )
  }

  if (dataStatus === 'error') {
    return (
      <main className="catalog-message full-page" role="alert">
        <p>Couldn’t load the directory.</p>
        <button type="button" onClick={() => {
          setDataStatus('loading')
          setDirectoryAttempt((value) => value + 1)
        }}>Retry directory</button>
      </main>
    )
  }

  const selectedProfileContent = selected ? (
    <div className="lu-person" key={selected}>
      <ProfileView
        person={selectedSummaryComedian}
        people={comedians}
        ready={Boolean(selectedComedian)}
        error={profileStatus === 'error'}
        onRetry={retryProfile}
        onSelect={(person) => selectNode(person.slug)}
        onFilterTag={filterByTag}
      />
    </div>
  ) : null

  const graphDirectoryList = (
    <div className="lu-gallery">
      {panelList.length === 0 && hasPanelFilter ? (
        <section className="graph-directory-empty-state" aria-live="polite" aria-labelledby="graph-directory-empty-title">
          <div className="graph-directory-empty-icon" aria-hidden="true">
            <SearchX size={22} />
          </div>
          <h2 id="graph-directory-empty-title">No matches</h2>
          <p>Try a different name or remove a filter.</p>
          <button type="button" className="graph-directory-reset-button" onClick={resetDirectoryFilters}>
            <RotateCcw size={16} />
            Reset filters
          </button>
        </section>
      ) : (
        panelList.map(({ comedian, tasteScore }) => (
          <ComedianListRow
            key={comedian.slug}
            comedian={comedian}
            tasteScore={tasteScore}
            onHover={isCompactGraphLayout ? undefined : hoverRow}
            onSelect={selectNode}
          />
        ))
      )}
    </div>
  )

  const activeFilterChips = [
    categoryFilter !== 'all' && {
      key: 'category',
      label: CATEGORY_FILTERS.find((filter) => filter.value === categoryFilter)?.label || categoryFilter,
      onRemove: () => setCategoryFilter('all'),
    },
    activeMood && { key: 'mood', label: activeMood, onRemove: () => setActiveMood('') },
    tagFilter && { key: 'style', label: tagFilter, onRemove: () => setTagFilter('') },
    hasTasteFilter && { key: 'taste', label: `Taste (${tasteFilterCount})`, onRemove: resetTasteFilters },
    sortMode !== DEFAULT_GRAPH_SORT && {
      key: 'sort',
      label: GRAPH_SORT_OPTIONS.find((option) => option.value === sortMode)?.label || sortMode,
      onRemove: () => setSortMode(DEFAULT_GRAPH_SORT),
    },
    activeCluster && { key: 'cluster', label: 'Map group', onRemove: () => setActiveCluster('') },
  ].filter(Boolean)

  return (
    <div className="lu-app">
      <WelcomeModal
        open={isWelcomeOpen}
        onClose={dismissWelcome}
        compact={isCompactGraphLayout}
      />
      <DirectoryFiltersSheet
        open={isFiltersOpen}
        onClose={closeFilters}
        resultCount={panelList.length}
        categoryValue={categoryFilter}
        onCategoryChange={setCategoryFilter}
        styleValue={tagFilter}
        onStyleChange={setTagFilter}
        moodValue={activeMood}
        onMoodChange={setActiveMood}
        tasteTarget={tasteTarget}
        onTasteChange={setTasteAxis}
        sortValue={sortMode}
        sortOptions={GRAPH_SORT_OPTIONS}
        onSortChange={setSortMode}
        onApplyRecipe={applyRecipe}
        onResetAll={clearFilterChips}
      />
      <div className="lu-workspace">
        <main className="lu-directory" aria-label={selected ? 'Comedian profile' : 'Comedian directory'}>
          {!selected && <h1 className="sr-only">Lineup comedian directory</h1>}
          <div className="lu-tools">
            <LineupBar
              onHelp={() => setWelcomeOpen(true)}
              onBack={selected ? clearSelection : undefined}
              onRandom={selectRandomComedian}
              canShuffle={panelList.length > 0}
            />
            {!selected && (
              <DirectoryFilterControls
                activeFilters={activeFilterChips}
                onOpenFilters={() => setFiltersOpen(true)}
                onClearFilters={clearFilterChips}
                query={query}
                onQuery={setQuery}
                count={panelList.length}
              />
            )}
          </div>
          <div className="lu-scroll" ref={panelBodyRef}>
            {selected ? selectedProfileContent : graphDirectoryList}
          </div>
        </main>

        {!isCompactGraphLayout && (
          <aside className="lu-map" ref={setGraphWrap} aria-label="Comedy map">
            <div className="lu-map-switch" role="group" aria-label="Map view">
              <button type="button" aria-pressed={fullMap} onClick={() => { setHover(null); setFullMap(true) }}>
                <Network size={16} aria-hidden /> Full map
              </button>
              <button type="button" aria-pressed={!fullMap} onClick={() => { setHover(null); setFullMap(false) }}>
                <Orbit size={16} aria-hidden /> Connections
              </button>
            </div>
            {!fullMap ? (
              <ConnectionMap people={comedians} centerSlug={centerSlug} selected={selected} onSelect={selectNode} />
            ) : graph ? (
              <LoadBoundary fallback={(
                <div className="catalog-message map-message" role="status">
                  <MapError onRetry={reloadWhenOnline} />
                </div>
              )}>
                <Suspense fallback={null}>
                  <D3ForceCanvas
                    width={dims.width}
                    height={dims.height}
                    nodes={graphData.nodes}
                    links={graphData.links}
                    selectedId={selected}
                    focusId={focus}
                    hasGraphFilter={hasGraphFilter}
                    visibleNodeIds={graphFilteredSlugs}
                    fitRequest={fitRequest}
                    onNodeHover={selected ? undefined : hoverNode}
                    onNodeSelect={(slug) => selectNode(slug)}
                    onBackgroundClick={clearSelection}
                  />
                </Suspense>
              </LoadBoundary>
            ) : (
              <div className="catalog-message map-message" role="status">
                {graphError ? (
                  <MapError onRetry={() => {
                    setGraphError(false)
                    setGraphAttempt((value) => value + 1)
                  }} />
                ) : <span className="lineup-loading-state">Loading the map…</span>}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
