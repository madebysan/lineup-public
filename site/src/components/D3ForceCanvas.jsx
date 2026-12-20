import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
} from 'd3-force'
import { resolveLineupColor, resolveLineupFontFamily } from '../lib/lineup-fonts'

function reduceMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const TMDB_IMG = 'https://image.tmdb.org/t/p/w185'
const GRAPH_NODE_STROKE = 'rgba(46,38,30,0.38)'
const GRAPH_LAYOUT_RADIUS = 470
const NODE_PICK_RADIUS = 28
const MIN_ZOOM = 0.32
const MAX_ZOOM = 4.8
const LABEL_ZOOM_THRESHOLD = 3.2
const DEFAULT_DENSE_ZOOM = 1.78
const FOCUS_TRANSITION_MS = 280
const INITIAL_SIMULATION_TICKS = 420
const SIMULATION_WAKE_ALPHA = 0.018
const SIMULATION_WAKE_MS = 180
const ZOOM_BUTTON_FACTOR = 1.22

function hashSlug(value) {
  return [...String(value)].reduce((hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0, 0)
}

function seededPoint(id) {
  const hash = Math.abs(hashSlug(id))
  const angle = ((hash % 360) * Math.PI) / 180
  const normalizedRing = ((hash >>> 8) % 1000) / 1000
  const ring = 34 + Math.sqrt(normalizedRing) * GRAPH_LAYOUT_RADIUS
  return {
    x: Math.cos(angle) * ring,
    y: Math.sin(angle) * ring,
  }
}

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function radiusForNode(node) {
  return Math.max(8, Math.min(24, 7 + Number(node.val || 1) * 1.25))
}

function getLinkNodeId(value) {
  return typeof value === 'object' && value ? value.id : value
}

function screenToWorld(point, transform) {
  return {
    x: (point.x - transform.x) / transform.k,
    y: (point.y - transform.y) / transform.k,
  }
}

function getPointerPoint(event, element) {
  const rect = element.getBoundingClientRect()
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  }
}

function createAdjacency(nodes, links) {
  const adjacency = new Map(nodes.map((node) => [node.id, new Set()]))
  links.forEach((link) => {
    const source = getLinkNodeId(link.source)
    const target = getLinkNodeId(link.target)
    adjacency.get(source)?.add(target)
    adjacency.get(target)?.add(source)
  })
  return adjacency
}

function isImageReady(value) {
  return value instanceof HTMLImageElement && value.complete && value.naturalWidth > 0
}

function getCoverCrop(image) {
  const sourceWidth = image.naturalWidth
  const sourceHeight = image.naturalHeight
  const sourceRatio = sourceWidth / sourceHeight

  if (sourceRatio > 1) {
    return {
      height: sourceHeight,
      width: sourceHeight,
      x: (sourceWidth - sourceHeight) / 2,
      y: 0,
    }
  }

  return {
    height: sourceWidth,
    width: sourceWidth,
    x: 0,
    y: (sourceHeight - sourceWidth) / 2,
  }
}

function isVisibleNode(node, hasGraphFilter, visibleNodeIds) {
  return !hasGraphFilter || visibleNodeIds?.has(node.id)
}

function clampZoom(value) {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value))
}

function easeOutStrong(progress) {
  return 1 - (1 - progress) ** 4
}

export default function D3ForceCanvas({
  width,
  height,
  nodes,
  links,
  selectedId = '',
  focusId = '',
  hasGraphFilter = false,
  visibleNodeIds = null,
  fitRequest = null,
  onNodeHover,
  onNodeSelect,
  onBackgroundClick,
}) {
  const canvasRef = useRef(null)
  const simulationRef = useRef(null)
  const animationFrameRef = useRef(null)
  const fallbackDrawTimerRef = useRef(null)
  const drawGraphRef = useRef(() => {})
  const focusAnimationFrameRef = useRef(null)
  const nodesRef = useRef([])
  const linksRef = useRef([])
  const adjacencyRef = useRef(new Map())
  const imagesRef = useRef(new Map())
  const inFlightImagesRef = useRef(new Map())
  const transformRef = useRef({ x: 0, y: 0, k: 1 })
  const dragStateRef = useRef(null)
  const transformAnimationRef = useRef(null)
  const settleFitTimerRef = useRef(null)
  const simulationWakeTimerRef = useRef(null)
  const lastSimulationWakeRef = useRef(0)
  const lastFitRequestRef = useRef(null)
  const userViewInteractedRef = useRef(false)
  const fitRequestRef = useRef(fitRequest)
  const selectedIdRef = useRef(selectedId)
  const focusIdRef = useRef(focusId)
  const focusTransitionRef = useRef({
    fromId: focusId || selectedId || '',
    progress: 1,
    startedAt: 0,
    toId: focusId || selectedId || '',
  })
  const hasGraphFilterRef = useRef(hasGraphFilter)
  const visibleNodeIdsRef = useRef(visibleNodeIds)
  // Size lives in a ref so resizing re-fits the view without rebuilding the simulation.
  const sizeRef = useRef({ width, height })
  const hasSize = Boolean(width && height)

  const scheduleDraw = useCallback(() => {
    if (animationFrameRef.current || fallbackDrawTimerRef.current) return

    function draw() {
      if (animationFrameRef.current) {
        window.cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
      if (fallbackDrawTimerRef.current) {
        window.clearTimeout(fallbackDrawTimerRef.current)
        fallbackDrawTimerRef.current = null
      }
      drawGraphRef.current()
    }

    animationFrameRef.current = window.requestAnimationFrame(() => {
      animationFrameRef.current = null
      if (fallbackDrawTimerRef.current) {
        window.clearTimeout(fallbackDrawTimerRef.current)
        fallbackDrawTimerRef.current = null
      }
      drawGraphRef.current()
    })
    fallbackDrawTimerRef.current = window.setTimeout(draw, 80)
  }, [])

  useEffect(() => {
    const observer = new MutationObserver(scheduleDraw)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
    return () => observer.disconnect()
  }, [scheduleDraw])

  const drawNow = useCallback(() => {
    if (animationFrameRef.current) {
      window.cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    if (fallbackDrawTimerRef.current) {
      window.clearTimeout(fallbackDrawTimerRef.current)
      fallbackDrawTimerRef.current = null
    }
    drawGraphRef.current()
  }, [])

  const animateFocusTransition = useCallback(() => {
    if (focusAnimationFrameRef.current) return

    const animate = (now) => {
      const transition = focusTransitionRef.current
      const progress = Math.min((now - transition.startedAt) / FOCUS_TRANSITION_MS, 1)
      transition.progress = easeOutStrong(progress)
      drawGraphRef.current()

      if (progress < 1) {
        focusAnimationFrameRef.current = window.requestAnimationFrame(animate)
      } else {
        focusAnimationFrameRef.current = null
        focusTransitionRef.current = {
          fromId: transition.toId,
          progress: 1,
          startedAt: now,
          toId: transition.toId,
        }
        drawGraphRef.current()
      }
    }

    focusAnimationFrameRef.current = window.requestAnimationFrame(animate)
  }, [])

  useEffect(() => {
    selectedIdRef.current = selectedId
    focusIdRef.current = focusId
    fitRequestRef.current = fitRequest
    hasGraphFilterRef.current = hasGraphFilter
    visibleNodeIdsRef.current = visibleNodeIds
  }, [fitRequest, focusId, hasGraphFilter, selectedId, visibleNodeIds])

  useEffect(() => {
    const previousFocusId = focusTransitionRef.current.toId
    const nextFocusId = focusId || selectedId || ''

    if (previousFocusId !== nextFocusId) {
      focusTransitionRef.current = {
        fromId: previousFocusId,
        progress: 0,
        startedAt: performance.now(),
        toId: nextFocusId,
      }
      if (focusAnimationFrameRef.current) {
        window.cancelAnimationFrame(focusAnimationFrameRef.current)
        focusAnimationFrameRef.current = null
      }
      if (reduceMotion()) {
        focusTransitionRef.current = { ...focusTransitionRef.current, fromId: nextFocusId, progress: 1 }
        drawGraphRef.current()
        return
      }
      animateFocusTransition()

      if (!selectedId && nextFocusId && simulationRef.current) {
        const now = performance.now()
        if (now - lastSimulationWakeRef.current > 520) {
          lastSimulationWakeRef.current = now
          if (simulationWakeTimerRef.current) window.clearTimeout(simulationWakeTimerRef.current)
          simulationRef.current.alphaTarget(SIMULATION_WAKE_ALPHA).restart()
          simulationWakeTimerRef.current = window.setTimeout(() => {
            simulationWakeTimerRef.current = null
            simulationRef.current?.alphaTarget(0)
          }, SIMULATION_WAKE_MS)
        }
      }
      return
    }

    drawGraphRef.current()
  }, [animateFocusTransition, focusId, hasGraphFilter, selectedId, visibleNodeIds])

  const getFitNodes = useCallback((request) => {
    const allNodes = nodesRef.current
    if (!request || request.kind === 'map') {
      return allNodes.filter((node) => isVisibleNode(node, hasGraphFilterRef.current, visibleNodeIdsRef.current))
    }

    return allNodes.filter((node) => isVisibleNode(node, hasGraphFilterRef.current, visibleNodeIdsRef.current))
  }, [])

  const setTransformForNodes = useCallback((targetNodes, {
    duration = 0,
    padding = 90,
    zoomFactor = 1,
    centerOffsetX = 0,
    centerOffsetY = 0,
  } = {}) => {
    const { width, height } = sizeRef.current
    const drawableNodes = targetNodes.filter((node) => Number.isFinite(node.x) && Number.isFinite(node.y))
    if (!drawableNodes.length || !width || !height) return

    const minX = Math.min(...drawableNodes.map((node) => node.x - node.radius))
    const maxX = Math.max(...drawableNodes.map((node) => node.x + node.radius))
    const minY = Math.min(...drawableNodes.map((node) => node.y - node.radius))
    const maxY = Math.max(...drawableNodes.map((node) => node.y + node.radius))
    const graphWidth = Math.max(maxX - minX, 1)
    const graphHeight = Math.max(maxY - minY, 1)
    const availableWidth = Math.max(width - padding * 2, width * 0.24)
    const availableHeight = Math.max(height - padding * 2, height * 0.24)
    const targetZoom = clampZoom(Math.min(
      availableWidth / graphWidth,
      availableHeight / graphHeight,
    ) * zoomFactor)
    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2
    const nextTransform = {
      k: targetZoom,
      x: width / 2 + centerOffsetX - centerX * targetZoom,
      y: height / 2 + centerOffsetY - centerY * targetZoom,
    }

    if (transformAnimationRef.current) {
      window.cancelAnimationFrame(transformAnimationRef.current)
      transformAnimationRef.current = null
    }

    if (!duration || reduceMotion()) {
      transformRef.current = nextTransform
      scheduleDraw()
      return
    }

    const start = transformRef.current
    const startedAt = performance.now()
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1)
      const eased = easeOutStrong(progress)
      transformRef.current = {
        x: start.x + (nextTransform.x - start.x) * eased,
        y: start.y + (nextTransform.y - start.y) * eased,
        k: start.k + (nextTransform.k - start.k) * eased,
      }
      scheduleDraw()
      if (progress < 1) {
        transformAnimationRef.current = window.requestAnimationFrame(animate)
      } else {
        transformAnimationRef.current = null
      }
    }
    transformAnimationRef.current = window.requestAnimationFrame(animate)
  }, [scheduleDraw])

  const fitGraphView = useCallback((request, {
    duration = 0,
    padding = window.innerWidth <= 860 ? 60 : 90,
    zoomFactor = DEFAULT_DENSE_ZOOM,
    centerOffsetX = 0,
    centerOffsetY = 0,
  } = {}) => {
    const normalizedRequest = request || { kind: 'map' }
    lastFitRequestRef.current = normalizedRequest
    setTransformForNodes(getFitNodes(normalizedRequest), {
      duration,
      padding,
      zoomFactor,
      centerOffsetX,
      centerOffsetY,
    })
  }, [getFitNodes, setTransformForNodes])

  const markUserViewInteraction = useCallback(() => {
    userViewInteractedRef.current = true

    if (transformAnimationRef.current) {
      window.cancelAnimationFrame(transformAnimationRef.current)
      transformAnimationRef.current = null
    }

    if (settleFitTimerRef.current) {
      window.clearTimeout(settleFitTimerRef.current)
      settleFitTimerRef.current = null
    }
  }, [])

  const zoomAtPoint = useCallback((point, zoomFactor) => {
    markUserViewInteraction()

    const transform = transformRef.current
    const worldBefore = screenToWorld(point, transform)
    const nextZoom = clampZoom(transform.k * zoomFactor)

    transformRef.current = {
      k: nextZoom,
      x: point.x - worldBefore.x * nextZoom,
      y: point.y - worldBefore.y * nextZoom,
    }
    scheduleDraw()
  }, [markUserViewInteraction, scheduleDraw])

  const zoomAtCenter = useCallback((zoomFactor) => {
    const { width, height } = sizeRef.current
    zoomAtPoint({ x: width / 2, y: height / 2 }, zoomFactor)
  }, [zoomAtPoint])

  const zoomToFit = useCallback(() => {
    userViewInteractedRef.current = false
    const lastFitRequest = lastFitRequestRef.current || {}
    fitGraphView({
      kind: 'map',
      zoomFactor: lastFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
      centerOffsetX: lastFitRequest.centerOffsetX || 0,
      centerOffsetY: lastFitRequest.centerOffsetY || 0,
    }, {
      duration: 360,
      padding: window.innerWidth <= 860 ? 60 : 90,
      zoomFactor: lastFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
      centerOffsetX: lastFitRequest.centerOffsetX || 0,
      centerOffsetY: lastFitRequest.centerOffsetY || 0,
    })
  }, [fitGraphView])

  const scheduleSettledFit = useCallback((request) => {
    if (settleFitTimerRef.current) window.clearTimeout(settleFitTimerRef.current)
    const normalizedRequest = request || lastFitRequestRef.current || { kind: 'map' }
    settleFitTimerRef.current = window.setTimeout(() => {
      settleFitTimerRef.current = null
      if (userViewInteractedRef.current) return
      fitGraphView(normalizedRequest, {
        duration: 280,
        padding: normalizedRequest.kind === 'selection'
          ? window.innerWidth <= 860 ? 86 : 128
          : window.innerWidth <= 860 ? 60 : 90,
        zoomFactor: normalizedRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
        centerOffsetX: normalizedRequest.centerOffsetX || 0,
        centerOffsetY: normalizedRequest.centerOffsetY || 0,
      })
    }, 720)
  }, [fitGraphView])

  useEffect(() => {
    if (!hasSize || !nodes.length) return undefined

    const { width, height } = sizeRef.current
    const nextNodes = nodes.map((node) => {
      const seed = seededPoint(node.id)
      return {
        ...node,
        ...seed,
        radius: radiusForNode(node),
      }
    })
    const nextLinks = links.map((link) => ({ ...link }))

    nodesRef.current = nextNodes
    linksRef.current = nextLinks
    adjacencyRef.current = createAdjacency(nextNodes, nextLinks)
    transformRef.current = { x: width / 2, y: height / 2, k: 1 }
    userViewInteractedRef.current = false

    const simulation = forceSimulation(nextNodes)
        .force('link', forceLink(nextLinks)
        .id((node) => node.id)
        .distance((link) => 66 + (1 - Number(link.weight || 0.5)) * 100)
        .strength((link) => 0.05 + Number(link.weight || 0.5) * 0.07)
        .iterations(1))
      .force('charge', forceManyBody().strength(-100).distanceMin(52).distanceMax(455))
      .force('collide', forceCollide((node) => node.radius + 17).strength(1).iterations(3))
      .force('x', forceX(0).strength(0.032))
      .force('y', forceY(0).strength(0.032))
      .alpha(0.72)
      .alphaDecay(0.062)
      .velocityDecay(0.58)
      .on('tick', scheduleDraw)
      .on('end', () => {
        if (!userViewInteractedRef.current && lastFitRequestRef.current) {
          fitGraphView(lastFitRequestRef.current, {
            duration: 240,
            padding: lastFitRequestRef.current.kind === 'selection'
              ? window.innerWidth <= 860 ? 86 : 128
              : window.innerWidth <= 860 ? 60 : 90,
            zoomFactor: lastFitRequestRef.current.zoomFactor || DEFAULT_DENSE_ZOOM,
            centerOffsetX: lastFitRequestRef.current.centerOffsetX || 0,
            centerOffsetY: lastFitRequestRef.current.centerOffsetY || 0,
          })
        }
        scheduleDraw()
      })

    // Settle before the first draw instead of drifting after load.
    if (reduceMotion()) simulation.stop().tick(70)
    const currentFitRequest = fitRequestRef.current || {}
    const initialFitRequest = selectedIdRef.current
      ? {
          kind: 'selection',
          slug: selectedIdRef.current,
          zoomFactor: currentFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
          centerOffsetX: currentFitRequest.centerOffsetX || 0,
          centerOffsetY: currentFitRequest.centerOffsetY || 0,
        }
      : {
          kind: 'map',
          zoomFactor: currentFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
          centerOffsetX: currentFitRequest.centerOffsetX || 0,
          centerOffsetY: currentFitRequest.centerOffsetY || 0,
        }

    simulation.tick(INITIAL_SIMULATION_TICKS)
    fitGraphView(initialFitRequest, {
      padding: window.innerWidth <= 860 ? 60 : 90,
      zoomFactor: initialFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
      centerOffsetX: initialFitRequest.centerOffsetX || 0,
      centerOffsetY: initialFitRequest.centerOffsetY || 0,
    })
    if (!reduceMotion()) {
      scheduleSettledFit(initialFitRequest)
      simulation.alpha(0.055).restart()
    }
    simulationRef.current = simulation
    scheduleDraw()

    return () => {
      simulation.stop()
      simulationRef.current = null
    }
  }, [fitGraphView, hasSize, links, nodes, scheduleDraw, scheduleSettledFit])

  useEffect(() => {
    if (!nodes.length) return undefined

    let alive = true
    const imageCache = imagesRef.current
    const inFlightImages = inFlightImagesRef.current
    const uncachedNodes = nodes.filter((node) => {
      const cachedImage = imageCache.get(node.id)
      return cachedImage === undefined || (cachedImage === null && !inFlightImages.has(node.id))
    })

    function cacheImage(nodeId, image) {
      inFlightImages.delete(nodeId)
      if (!alive) return
      imageCache.set(nodeId, image)
      scheduleDraw()
    }

    uncachedNodes.forEach((node) => {
      imageCache.set(node.id, null)
      const localImage = new Image()
      inFlightImages.set(node.id, localImage)
      localImage.decoding = 'async'
      localImage.onload = () => cacheImage(node.id, localImage)
      localImage.onerror = () => {
        if (!node.tmdb) {
          cacheImage(node.id, false)
          return
        }

        const tmdbImage = new Image()
        inFlightImages.set(node.id, tmdbImage)
        tmdbImage.decoding = 'async'
        tmdbImage.onload = () => cacheImage(node.id, tmdbImage)
        tmdbImage.onerror = () => cacheImage(node.id, false)
        tmdbImage.src = `${TMDB_IMG}${node.tmdb}`
      }
      localImage.src = node.img
    })

    return () => {
      alive = false
      uncachedNodes.forEach((node) => {
        inFlightImages.delete(node.id)
        if (imageCache.get(node.id) === null) {
          imageCache.delete(node.id)
        }
      })
    }
  }, [nodes, scheduleDraw])

  useEffect(() => {
    if (!fitRequest || !hasSize || !nodesRef.current.length) return
    userViewInteractedRef.current = false
    fitGraphView(fitRequest, {
      duration: fitRequest.duration || 0,
      padding: fitRequest.padding || (window.innerWidth <= 860 ? 60 : 90),
      zoomFactor: fitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
      centerOffsetX: fitRequest.centerOffsetX || 0,
      centerOffsetY: fitRequest.centerOffsetY || 0,
    })
    scheduleSettledFit(fitRequest)
  }, [fitGraphView, fitRequest, hasSize, scheduleSettledFit])

  // Runs before paint so a resized canvas never shows a stretched frame. Keeps the
  // fitted view fitted, or keeps the user's panned view centred.
  useLayoutEffect(() => {
    const previous = sizeRef.current
    sizeRef.current = { width, height }
    if (!width || !height || !nodesRef.current.length) return
    if (previous.width === width && previous.height === height) return

    const lastFitRequest = lastFitRequestRef.current
    if (!userViewInteractedRef.current && lastFitRequest && !transformAnimationRef.current) {
      fitGraphView(lastFitRequest, {
        padding: lastFitRequest.kind === 'selection'
          ? window.innerWidth <= 860 ? 86 : 128
          : window.innerWidth <= 860 ? 60 : 90,
        zoomFactor: lastFitRequest.zoomFactor || DEFAULT_DENSE_ZOOM,
        centerOffsetX: lastFitRequest.centerOffsetX || 0,
        centerOffsetY: lastFitRequest.centerOffsetY || 0,
      })
      return
    }

    const transform = transformRef.current
    transformRef.current = {
      ...transform,
      x: transform.x + (width - previous.width) / 2,
      y: transform.y + (height - previous.height) / 2,
    }
  }, [fitGraphView, height, width])

  function drawGraph() {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const pixelRatio = window.devicePixelRatio || 1
    const displayWidth = width
    const displayHeight = height
    if (!displayWidth || !displayHeight) return

    const canvasWidth = Math.round(displayWidth * pixelRatio)
    const canvasHeight = Math.round(displayHeight * pixelRatio)
    if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
      canvas.width = canvasWidth
      canvas.height = canvasHeight
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    ctx.clearRect(0, 0, displayWidth, displayHeight)
    ctx.fillStyle = '#f8f1e6'
    ctx.fillRect(0, 0, displayWidth, displayHeight)

    const transform = transformRef.current
    const focusTransition = focusTransitionRef.current
    const focusProgress = focusTransition.progress
    const fromFocusId = focusTransition.fromId
    const toFocusId = focusTransition.toId
    const hasFocus = Boolean(fromFocusId || toFocusId)
    const fromNeighbors = fromFocusId ? adjacencyRef.current.get(fromFocusId) : null
    const toNeighbors = toFocusId ? adjacencyRef.current.get(toFocusId) : null
    const fromFocusSet = new Set([fromFocusId, ...(fromNeighbors || [])])
    const toFocusSet = new Set([toFocusId, ...(toNeighbors || [])])
    const activeVisibleNodeIds = visibleNodeIdsRef.current
    const activeGraphFilter = hasGraphFilterRef.current
    const nodeById = new Map(nodesRef.current.map((node) => [node.id, node]))
    const primaryColor = resolveLineupColor('primary')

    function getDrawPosition(value) {
      const node = typeof value === 'object' && value ? value : nodeById.get(value)
      if (!node) return { x: 0, y: 0 }
      return node
    }

    function getNodeFocusWeight(nodeId) {
      if (!hasFocus) return 0
      let weight = 0
      if (fromFocusId && fromFocusSet.has(nodeId)) weight = Math.max(weight, 1 - focusProgress)
      if (toFocusId && toFocusSet.has(nodeId)) weight = Math.max(weight, focusProgress)
      return weight
    }

    function getCenterFocusWeight(nodeId) {
      if (!hasFocus) return 0
      let weight = 0
      if (fromFocusId && fromFocusId === nodeId) weight = Math.max(weight, 1 - focusProgress)
      if (toFocusId && toFocusId === nodeId) weight = Math.max(weight, focusProgress)
      return weight
    }

    function getLinkFocusWeight(sourceId, targetId) {
      if (!hasFocus) return 0
      let weight = 0
      if (fromFocusId && (sourceId === fromFocusId || targetId === fromFocusId)) {
        weight = Math.max(weight, 1 - focusProgress)
      }
      if (toFocusId && (sourceId === toFocusId || targetId === toFocusId)) {
        weight = Math.max(weight, focusProgress)
      }
      return weight
    }

    ctx.save()
    ctx.translate(transform.x, transform.y)
    ctx.scale(transform.k, transform.k)

    linksRef.current.forEach((link) => {
      const source = link.source
      const target = link.target
      const sourceId = getLinkNodeId(source)
      const targetId = getLinkNodeId(target)
      const sourcePosition = getDrawPosition(source)
      const targetPosition = getDrawPosition(target)
      if (!Number.isFinite(sourcePosition.x) || !Number.isFinite(targetPosition.x)) return
      if (activeGraphFilter && (!activeVisibleNodeIds?.has(sourceId) || !activeVisibleNodeIds?.has(targetId))) return

      const linkFocusWeight = getLinkFocusWeight(sourceId, targetId)

      ctx.globalAlpha = hasFocus
        ? 0.035 + linkFocusWeight * 0.72
        : 0.105
      ctx.lineWidth = (hasFocus ? 0.62 + linkFocusWeight * 2.15 : 0.8) / transform.k
      ctx.strokeStyle = linkFocusWeight > 0
        ? resolveLineupColor('primary', 0.74)
        : 'rgba(47,113,112,0.38)'
      ctx.beginPath()
      ctx.moveTo(sourcePosition.x, sourcePosition.y)
      ctx.lineTo(targetPosition.x, targetPosition.y)
      ctx.stroke()
    })

    nodesRef.current.forEach((node) => {
      if (!isVisibleNode(node, activeGraphFilter, activeVisibleNodeIds)) return

      const isSelected = node.id === selectedIdRef.current
      const focusWeight = getNodeFocusWeight(node.id)
      const centerFocusWeight = getCenterFocusWeight(node.id)
      const drawPosition = getDrawPosition(node)
      const dim = hasFocus && focusWeight <= 0.01
      const radius = node.radius * (
        isSelected
          ? 1.32
          : 1 + centerFocusWeight * 0.24 + Math.max(focusWeight - centerFocusWeight, 0) * 0.08
      )

      ctx.globalAlpha = hasFocus ? 0.14 + focusWeight * 0.86 : 1
      const image = imagesRef.current.get(node.id)
      if (isImageReady(image)) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(drawPosition.x, drawPosition.y, radius, 0, Math.PI * 2)
        ctx.clip()
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        const crop = getCoverCrop(image)
        ctx.drawImage(
          image,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          drawPosition.x - radius,
          drawPosition.y - radius,
          radius * 2,
          radius * 2,
        )
        ctx.restore()
      } else {
        ctx.beginPath()
        ctx.arc(drawPosition.x, drawPosition.y, radius, 0, Math.PI * 2)
        ctx.fillStyle = '#decbb6'
        ctx.fill()
        ctx.fillStyle = '#5f574e'
        ctx.font = `700 ${Math.max(5.8, radius * 0.45)}px ${resolveLineupFontFamily('metadata')}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(getInitials(node.name), drawPosition.x, drawPosition.y)
      }

      ctx.beginPath()
      ctx.arc(drawPosition.x, drawPosition.y, radius + (isSelected ? 5 / transform.k : 2 / transform.k), 0, Math.PI * 2)
      if (centerFocusWeight > 0.02 || isSelected) {
        ctx.save()
        ctx.globalAlpha = isSelected ? 0.34 : centerFocusWeight * 0.32
        ctx.shadowColor = resolveLineupColor('primary', 0.55)
        ctx.shadowBlur = (isSelected ? 18 : 12 * centerFocusWeight) / transform.k
        ctx.strokeStyle = resolveLineupColor('primary', 0.42)
        ctx.lineWidth = (isSelected ? 8 : 5 * centerFocusWeight) / transform.k
        ctx.stroke()
        ctx.restore()
      }

      ctx.beginPath()
      ctx.arc(drawPosition.x, drawPosition.y, radius + (isSelected ? 5 / transform.k : 2 / transform.k), 0, Math.PI * 2)
      ctx.lineWidth = (isSelected ? 3.6 : 1.15 + centerFocusWeight * 2.05) / transform.k
      ctx.strokeStyle = isSelected || centerFocusWeight > 0.02 ? primaryColor : GRAPH_NODE_STROKE
      ctx.stroke()

      if ((isSelected || centerFocusWeight > 0.38 || transform.k >= LABEL_ZOOM_THRESHOLD) && !dim) {
        ctx.font = `700 ${Math.max(5.8, 12 / transform.k)}px ${resolveLineupFontFamily('primary')}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.lineWidth = 4 / transform.k
        ctx.strokeStyle = 'rgba(255,253,248,0.96)'
        ctx.strokeText(node.name, drawPosition.x, drawPosition.y + radius + 5 / transform.k)
        ctx.fillStyle = '#211f1b'
        ctx.fillText(node.name, drawPosition.x, drawPosition.y + radius + 5 / transform.k)
      }
    })

    ctx.restore()
    ctx.globalAlpha = 1
  }

  useLayoutEffect(() => {
    drawGraphRef.current = drawGraph
    drawGraph()
  })

  function findNodeAt(point) {
    const transform = transformRef.current
    const world = screenToWorld(point, transform)
    const searchRadius = NODE_PICK_RADIUS / transform.k
    let nearest = null
    let nearestDistance = Infinity

    nodesRef.current.forEach((node) => {
      if (!isVisibleNode(node, hasGraphFilterRef.current, visibleNodeIdsRef.current)) return

      const dx = node.x - world.x
      const dy = node.y - world.y
      const distance = Math.hypot(dx, dy)
      const radius = Math.max(searchRadius, node.radius + 8 / transform.k)
      if (distance <= radius && distance < nearestDistance) {
        nearest = node
        nearestDistance = distance
      }
    })

    return nearest
  }

  function handlePointerDown(event) {
    const canvas = canvasRef.current
    if (!canvas) return

    event.preventDefault()
    canvas.setPointerCapture(event.pointerId)
    const point = getPointerPoint(event, canvas)
    onNodeHover?.(null)
    dragStateRef.current = {
      type: 'pan',
      node: findNodeAt(point),
      startX: point.x,
      startY: point.y,
      originX: transformRef.current.x,
      originY: transformRef.current.y,
      hasMoved: false,
    }
  }

  function handlePointerMove(event) {
    const canvas = canvasRef.current
    if (!canvas) return

    const point = getPointerPoint(event, canvas)
    const dragState = dragStateRef.current

    if (dragState?.type === 'pan') {
      event.preventDefault()
      const movedX = point.x - dragState.startX
      const movedY = point.y - dragState.startY
      if (Math.hypot(movedX, movedY) > 4) {
        dragState.hasMoved = true
        markUserViewInteraction()
      }
      transformRef.current = {
        ...transformRef.current,
        x: dragState.originX + movedX,
        y: dragState.originY + movedY,
      }
      drawNow()
      return
    }

    const node = findNodeAt(point)
    onNodeHover?.(node?.id || null)
  }

  function handlePointerUp(event) {
    const canvas = canvasRef.current
    const dragState = dragStateRef.current
    if (canvas?.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)

    if (dragState?.type === 'pan' && !dragState.hasMoved) {
      if (dragState.node) {
        onNodeSelect?.(dragState.node.id)
      } else {
        onBackgroundClick?.()
      }
    }

    dragStateRef.current = null
    scheduleDraw()
  }

  function handlePointerLeave() {
    if (!dragStateRef.current) onNodeHover?.(null)
  }

  const handleWheel = useCallback((event) => {
    event.preventDefault()
    event.stopPropagation?.()
    const canvas = canvasRef.current
    if (!canvas) return

    const point = getPointerPoint(event, canvas)
    const zoomFactor = Math.exp(-event.deltaY * 0.001)
    zoomAtPoint(point, zoomFactor)
  }, [zoomAtPoint])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    function handleNativeWheel(event) {
      handleWheel(event)
    }

    canvas.addEventListener('wheel', handleNativeWheel, { passive: false })

    return () => {
      canvas.removeEventListener('wheel', handleNativeWheel)
    }
  }, [handleWheel])

  // Null the handles too: StrictMode remounts in development, and a stale handle
  // makes scheduleDraw think a draw is still pending, so the map stops redrawing.
  useEffect(() => () => {
    if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current)
    if (fallbackDrawTimerRef.current) window.clearTimeout(fallbackDrawTimerRef.current)
    if (focusAnimationFrameRef.current) window.cancelAnimationFrame(focusAnimationFrameRef.current)
    if (transformAnimationRef.current) window.cancelAnimationFrame(transformAnimationRef.current)
    if (settleFitTimerRef.current) window.clearTimeout(settleFitTimerRef.current)
    if (simulationWakeTimerRef.current) window.clearTimeout(simulationWakeTimerRef.current)
    animationFrameRef.current = null
    fallbackDrawTimerRef.current = null
    focusAnimationFrameRef.current = null
    transformAnimationRef.current = null
    settleFitTimerRef.current = null
    simulationWakeTimerRef.current = null
  }, [])

  return (
    <>
      <canvas
        ref={canvasRef}
        className="d3-force-canvas"
        style={{ width, height }}
        aria-label="Comedy taste map"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      />
      <div
        className="d3-force-controls"
        aria-label="Graph zoom controls"
        onPointerDown={(event) => {
          event.stopPropagation()
        }}
      >
        <button
          type="button"
          className="d3-force-control-button"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => zoomAtCenter(ZOOM_BUTTON_FACTOR)}
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          className="d3-force-control-button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => zoomAtCenter(1 / ZOOM_BUTTON_FACTOR)}
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="d3-force-control-button"
          aria-label="Zoom to fit"
          title="Zoom to fit"
          onClick={zoomToFit}
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </>
  )
}
