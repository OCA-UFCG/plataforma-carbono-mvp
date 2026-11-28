'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import { useCallback, useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@/app/territorios-mapa.css'
import type { MultiPolygon, Polygon } from 'geojson'
import MapLegend, { type LegendMarker } from './MapLegend'
import YearComparator, { type ComparatorSide } from './YearComparator'
import { STORY_BASEMAP } from '@/config/territorios/basemap'
import { UI_ICONS } from '@/config/territorios/icons'
import { MARK_OUTLINE_COLOR, STEP_COLORS } from '@/config/territorios/palette'
import { STORY_THEMES } from '@/config/territorios/story'
import { MAP_LOCALE, UI } from '@/config/territorios/storyScript'
import { vectorDataUrl } from '@/lib/mapa/vectorDataUrl'
import { interiorPoint } from '@/lib/territorios/interiorPoint'
import {
  CAATINGA_BBOX,
  MARKER_BELOW_PX,
  bboxSpanPx,
  frameBbox,
  frameOf,
  themeLegend,
  themeRaster,
  tileRequestKey,
  type TileRequest,
} from '@/lib/territorios/mapStyle'
import { COMPARATOR_START } from '@/lib/territorios/comparator'
import { outsideMask } from '@/lib/outsideMask'
import type { Basemap } from '@/types/mapa'
import type { StepId, TerritoryPayload, ThemeId } from '@/types/territorios'

export interface StoryMapProps {
  territory: TerritoryPayload
  step:      StepId
  /** The territory's own value on the legend's ramp, as a tick with its words under it. */
  legendMarker?: LegendMarker | null
  /**
   * False where the page does not scroll past the map (the phone's sheet): one
   * finger then pans the map instead of asking for two.
   */
  cooperative?:   boolean
  onUnauthorized: () => void
  /**
   * The land use year comparator, given on that tab alone: the map draws
   * `left` beside `right`, split by a divider. The years belong to the page,
   * which marks them on the chart; `shares` is each year's native vegetation.
   */
  comparator?: {
    left:     number
    right:    number
    onChange: (side: ComparatorSide, year: number) => void
    shares:   Record<number, number | null>
  }
}

type Bbox = TerritoryPayload['bbox']

const THEME_SOURCE = 'tema'
const THEME_LAYER = 'tema-raster'
const MASK_SOURCE = 'mascara'
const MASK_LAYER = 'mascara-preenchimento'
const BIOME_SOURCE = 'bioma'
const TERRITORY_SOURCE = 'territorio'
const TERRITORY_FILL = 'territorio-preenchimento'
const MARKER_SOURCE = 'territorio-ponto'

/** The pre-simplified boundary: the full file is 2.3 MB for a context line. */
const BIOME_OUTLINE_URL = '/data/vector/limite_caatinga_clip.geojson'

// Tokens of app/globals.css: --bg-texto-primario, --bg-fundo, --bg-fundo-inverso.
const INK = '#001d27'
const HALO = '#fefefb'
const MASK_COLOR = '#000f15'
/** --am-100, the panel's background under the map while its tiles load (territorios-mapa.css). */
const PANEL_COLOR = '#e6eaeb'
// --am-400. The biome used to share #ce8b44 with the settlements layer.
const BIOME_LINE = MARK_OUTLINE_COLOR

const MASK_OPACITY = 0.45
/** The rain step shows the surroundings on purpose, so they stay readable. */
const MASK_OPACITY_SURROUNDINGS = 0.25

const FIT = { padding: 32, maxZoom: 13 }
const FLY_MS = 1200

const EMPTY_COLLECTION = { type: 'FeatureCollection' as const, features: [] }

/** Tile URLs survive step changes, so returning to a step costs no request. */
const tileUrlCache = new Map<string, string>()

/** The rate limiter counts a 60 s window and a refused request does not enter it. */
const RATE_LIMITED_RETRY_MS = 10_000

// Earth Engine answered HTTP 429 to 92% of the story's tiles when MapLibre sent
// them 16 at a time (measured 2026-09-28). The tiles go through this protocol,
// which keeps a few in flight and retries a refused one after a growing pause.
const EE_PROTOCOL = 'eetile'
const EE_MAX_IN_FLIGHT = 4
const EE_MAX_ATTEMPTS = 5
const EE_RETRY_BASE_MS = 600

let eeInFlight = 0
const eeWaiting: Array<() => void> = []

function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('Aborted', 'AbortError')
}

function takeEeSlot(signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(abortReason(signal))
  if (eeInFlight < EE_MAX_IN_FLIGHT) {
    eeInFlight++
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const start = () => {
      signal.removeEventListener('abort', cancel)
      eeInFlight++
      resolve()
    }
    const cancel = () => {
      const i = eeWaiting.indexOf(start)
      if (i >= 0) eeWaiting.splice(i, 1)
      reject(abortReason(signal))
    }
    eeWaiting.push(start)
    signal.addEventListener('abort', cancel, { once: true })
  })
}

function releaseEeSlot() {
  eeInFlight--
  eeWaiting.shift()?.()
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(abortReason(signal))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}

const loadEeTile: maplibregl.AddProtocolAction = async (params, abortController) => {
  const url = `https://${params.url.slice(EE_PROTOCOL.length + 3)}`
  const { signal } = abortController
  for (let attempt = 1; ; attempt++) {
    await takeEeSlot(signal)
    let status: number
    try {
      const res = await fetch(url, { signal })
      if (res.ok) {
        return {
          data:         await res.arrayBuffer(),
          cacheControl: res.headers.get('Cache-Control'),
          expires:      res.headers.get('Expires'),
        }
      }
      status = res.status
    } finally {
      releaseEeSlot()
    }
    // The error event reads status and url, as on MapLibre's own AJAXError.
    if (status !== 429 || attempt === EE_MAX_ATTEMPTS) {
      throw Object.assign(new Error(`HTTP ${status}`), { status, url: params.url })
    }
    // Jittered, so the tiles refused together do not come back together.
    await pause(EE_RETRY_BASE_MS * 2 ** (attempt - 1) * (0.5 + Math.random()), signal)
  }
}

function themeOf(step: StepId): ThemeId | null {
  return STORY_THEMES.some((t) => t.id === step) ? (step as ThemeId) : null
}

/** The tile URL template, or the HTTP status that refused it (0 for a network failure). */
async function resolveTileUrl(request: TileRequest, signal: AbortSignal): Promise<string | number> {
  const key = tileRequestKey(request)
  const cached = tileUrlCache.get(key)
  if (cached) return cached

  try {
    const res = await fetch('/api/gee/tile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
    if (!res.ok) return res.status
    const { tileUrl } = await res.json() as { tileUrl?: string }
    if (typeof tileUrl !== 'string' || !tileUrl.startsWith('https://')) return 0
    const template = `${EE_PROTOCOL}://${tileUrl.slice('https://'.length)}`
    tileUrlCache.set(key, template)
    return template
  } catch {
    return 0
  }
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The open legend's height, left free below the territory so the legend does not cover it. */
function fitOptions(map: maplibregl.Map) {
  const container = map.getContainer()
  const legend = container.parentElement?.querySelector('.territorios-mapa-legenda:not(.territorios-mapa-legenda--fechada)')
  const below = Math.min(legend?.getBoundingClientRect().height ?? 0, container.clientHeight * 0.4)
  const edge = FIT.padding
  return { ...FIT, padding: { top: edge, right: edge, left: edge, bottom: edge + below } }
}

/** False when the container measures zero, as while hidden; the caller retries on resize. */
function moveTo(map: maplibregl.Map, bbox: Bbox, animate: boolean): boolean {
  const container = map.getContainer()
  if (container.clientWidth === 0 || container.clientHeight === 0) return false
  // A container that was hidden can still carry the size MapLibre gave it
  // then (400 x 300). Only on a real change: resize() fires the 'resize' event,
  // whose handler calls this function again.
  const canvas = map.getCanvas()
  if (canvas.clientWidth !== container.clientWidth || canvas.clientHeight !== container.clientHeight) map.resize()
  const bounds: maplibregl.LngLatBoundsLike = [[bbox[0], bbox[1]], [bbox[2], bbox[3]]]
  if (animate && !reducedMotion()) {
    // fitBounds flies (linear: false) unless told otherwise.
    map.fitBounds(bounds, { ...fitOptions(map), duration: FLY_MS })
  } else {
    const camera = map.cameraForBounds(bounds, fitOptions(map))
    if (camera) map.jumpTo(camera)
  }
  return true
}

/** On the biome view a small territory is a few pixels wide, and a dot marks where it is. */
function needsMarker(map: maplibregl.Map, bbox: Bbox): boolean {
  const container = map.getContainer()
  if (container.clientWidth === 0 || container.clientHeight === 0) return false
  const camera = map.cameraForBounds([[CAATINGA_BBOX[0], CAATINGA_BBOX[1]], [CAATINGA_BBOX[2], CAATINGA_BBOX[3]]], FIT)
  return camera?.zoom !== undefined && bboxSpanPx(bbox, camera.zoom) < MARKER_BELOW_PX
}

const ATTRIBUTION_SHOWN = 'maplibregl-compact-show'

/**
 * Keeps MapLibre's attribution folded into its (i) button unless the visitor
 * opened it. MapLibre opens it whenever it fills the text in and at other
 * points of its own, and on the 570 px panel the open text lies over the
 * frames' legend card. Returns the cleanup.
 */
function keepAttributionFolded(attribution: HTMLElement): () => void {
  let wantOpen = false
  // Capture runs before MapLibre's own toggle on the (i) button, so the class
  // change that follows is the visitor's and the observer lets it through.
  const onClick = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('.maplibregl-ctrl-attrib-button')) {
      wantOpen = !attribution.classList.contains(ATTRIBUTION_SHOWN)
    }
  }
  const fold = () => {
    if (!attribution.classList.contains(ATTRIBUTION_SHOWN)) wantOpen = false
    else if (!wantOpen) attribution.classList.remove(ATTRIBUTION_SHOWN)
  }
  const observer = new MutationObserver(fold)
  observer.observe(attribution, { attributes: true, attributeFilter: ['class'] })
  attribution.addEventListener('click', onClick, true)
  fold()
  return () => {
    observer.disconnect()
    attribution.removeEventListener('click', onClick, true)
  }
}

/**
 * The style of the story's maps, the theme raster aside: the basemap, the mask
 * outside the territory, the biome's outline and the territory's. The report's
 * map starts empty and fills the territory in as it loads, with the fill and
 * the dot of the overview hidden; the comparator's second map is made for one
 * territory on the land use tab, so it takes the territory's geometry and only
 * what that tab shows. That one is opaque, the panel's color under its
 * basemap, so the left year never shows through its side while its own tiles
 * load; its basemap comes mostly from the browser's cache.
 */
function storyStyle(basemap: Basemap, territory: TerritoryPayload | null): maplibregl.StyleSpecification {
  const geometry = territory?.geometry as Polygon | MultiPolygon | undefined
  const style: maplibregl.StyleSpecification = {
    version: 8,
    sources: {
      base: {
        type: 'raster', tiles: [basemap.url], tileSize: 256,
        attribution: basemap.attribution, maxzoom: basemap.maxZoom,
      },
      [MASK_SOURCE]:      { type: 'geojson', data: territory ? outsideMask(territory.geometry) : EMPTY_COLLECTION },
      [BIOME_SOURCE]:     { type: 'geojson', data: vectorDataUrl(BIOME_OUTLINE_URL) },
      [TERRITORY_SOURCE]: {
        type: 'geojson',
        data: geometry ? { type: 'Feature', properties: {}, geometry } : EMPTY_COLLECTION,
      },
    },
    layers: [
      { id: 'base', type: 'raster', source: 'base' },
      {
        id: MASK_LAYER, type: 'fill', source: MASK_SOURCE,
        paint: { 'fill-color': MASK_COLOR, 'fill-opacity': MASK_OPACITY },
      },
      {
        id: 'bioma-contorno', type: 'line', source: BIOME_SOURCE,
        paint: { 'line-color': BIOME_LINE, 'line-width': 1.5 },
      },
      {
        id: TERRITORY_FILL, type: 'fill', source: TERRITORY_SOURCE,
        layout: { visibility: 'none' },
        paint: { 'fill-color': STEP_COLORS.territorio, 'fill-opacity': 0.75 },
      },
      {
        id: 'territorio-halo', type: 'line', source: TERRITORY_SOURCE,
        layout: { 'line-join': 'round' },
        paint: { 'line-color': HALO, 'line-width': 5, 'line-opacity': 0.9 },
      },
      {
        id: 'territorio-contorno', type: 'line', source: TERRITORY_SOURCE,
        layout: { 'line-join': 'round' },
        paint: { 'line-color': INK, 'line-width': 2 },
      },
    ],
  }
  if (territory) {
    const background: maplibregl.LayerSpecification = { id: 'fundo', type: 'background', paint: { 'background-color': PANEL_COLOR } }
    return { ...style, layers: [background, ...style.layers.filter((l) => l.id !== TERRITORY_FILL)] }
  }
  style.sources[MARKER_SOURCE] = { type: 'geojson', data: EMPTY_COLLECTION }
  style.layers.push({
    id: MARKER_SOURCE, type: 'circle', source: MARKER_SOURCE,
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': 7,
      'circle-color': STEP_COLORS.territorio,
      'circle-stroke-width': 2,
      'circle-stroke-color': INK,
    },
  })
  return style
}

function setVisible(map: maplibregl.Map, layerId: string, visible: boolean) {
  if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
}

function paintStep(map: maplibregl.Map, step: StepId, bbox: Bbox) {
  const overview = step === 'territorio'
  setVisible(map, MASK_LAYER, !overview)
  map.setPaintProperty(MASK_LAYER, 'fill-opacity', frameOf(step) === 'entorno' ? MASK_OPACITY_SURROUNDINGS : MASK_OPACITY)
  setVisible(map, TERRITORY_FILL, overview)
  setVisible(map, MARKER_SOURCE, overview && needsMarker(map, bbox))
}

/**
 * The raster of a theme on one of the story's maps, once `map` has loaded: its
 * tile URL from /api/gee/tile (lib/territorios/storyTiles.ts lists the
 * requests served without a session: a new year or theme goes there too), then
 * a source and a layer under the mask. Returns true while the URL request has
 * failed, which shows "Mapa indisponível".
 */
function useThemeRaster(
  map: maplibregl.Map | null,
  themeId: ThemeId | null,
  year: string | undefined,
  onUnauthorizedRef: RefObject<() => void>,
): boolean {
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const activeKeyRef = useRef<string | null>(null)
  /** The URL template the theme source shows; null while none is attached. */
  const activeUrlRef = useRef<string | null>(null)
  const tileLoadedRef = useRef(false)
  /** Keys whose dead URL was already replaced once since their last loaded tile. */
  const renewedRef = useRef(new Set<string>())

  useEffect(() => {
    if (!map) return
    const onSourceData = (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId !== THEME_SOURCE || !e.tile) return
      tileLoadedRef.current = true
      if (activeKeyRef.current) renewedRef.current.delete(activeKeyRef.current)
    }
    // Failures before any tile loaded mean the URL is dead (an expired Earth
    // Engine token), and the cached URL goes with it. A 429 left after the
    // retries is load, not a dead URL. Neither shows "Mapa indisponível",
    // which is for the tile URL request alone.
    const onError = (e: maplibregl.ErrorEvent) => {
      const { sourceId, error } = e as maplibregl.ErrorEvent & { sourceId?: string }
      const key = activeKeyRef.current
      const template = activeUrlRef.current
      if (sourceId !== THEME_SOURCE || !key || !template || tileLoadedRef.current) return
      const { url, status } = (error ?? {}) as { url?: unknown; status?: unknown }
      if (status === 429) return
      // A late failure from the URL this one replaced says nothing about it.
      if (typeof url === 'string' && !url.startsWith(template.slice(0, template.indexOf('{')))) return

      tileUrlCache.delete(key)
      // The token can run out while the visitor stays on the step, so a dead
      // URL is replaced once; a second one in a row is left as it is.
      if (renewedRef.current.has(key)) return
      renewedRef.current.add(key)
      activeUrlRef.current = null
      setAttempt((n) => n + 1)
    }
    map.on('sourcedata', onSourceData)
    map.on('error', onError)
    return () => {
      map.off('sourcedata', onSourceData)
      map.off('error', onError)
    }
  }, [map])

  useEffect(() => {
    if (!map) return

    setVisible(map, THEME_LAYER, false)
    activeUrlRef.current = null
    if (!themeId) {
      activeKeyRef.current = null
      return
    }

    const { request, opacity, resampling } = themeRaster(themeId, year)
    const key = tileRequestKey(request)
    activeKeyRef.current = key
    const controller = new AbortController()
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    void resolveTileUrl(request, controller.signal).then((result) => {
      if (controller.signal.aborted) return
      if (typeof result === 'number') {
        if (result === 401) onUnauthorizedRef.current()
        setFailedKey(key)
        if (result === 429) retryTimer = setTimeout(() => setAttempt((n) => n + 1), RATE_LIMITED_RETRY_MS)
        return
      }

      activeUrlRef.current = result
      tileLoadedRef.current = false
      // A new source rather than setTiles: setTiles keeps the previous theme's
      // tiles wherever a new tile fails (a 429 from Earth Engine), so the rain
      // map showed patches of the previous step's map.
      if (map.getLayer(THEME_LAYER)) map.removeLayer(THEME_LAYER)
      if (map.getSource(THEME_SOURCE)) map.removeSource(THEME_SOURCE)
      map.addSource(THEME_SOURCE, { type: 'raster', tiles: [result], tileSize: 256 })
      // Below the mask, so the outside of the territory reads dimmed.
      map.addLayer({ id: THEME_LAYER, type: 'raster', source: THEME_SOURCE }, MASK_LAYER)
      map.setPaintProperty(THEME_LAYER, 'raster-opacity', opacity)
      map.setPaintProperty(THEME_LAYER, 'raster-resampling', resampling)
      setVisible(map, THEME_LAYER, true)
      setFailedKey((prev) => (prev === key ? null : prev))
    })

    return () => {
      controller.abort()
      clearTimeout(retryTimer)
    }
  }, [map, themeId, year, attempt, onUnauthorizedRef])

  return themeId !== null && failedKey === tileRequestKey(themeRaster(themeId, year).request)
}

/**
 * The comparator's right year: a second map over the report's, the same size,
 * clipped to the right of the divider. It takes no gesture (they pass through
 * to the map under it, whose zoom buttons and keys stay the only ones) and
 * follows that map's camera, so the two always show the same place. Made for
 * one territory on the land use tab and removed with either (StoryMap keys it).
 *
 * Its raster is set up after the map in this component, so leaving removes the
 * map and cancels its tile request in the same pass.
 */
function ComparatorMap({ main, territory, year, position, onUnauthorizedRef, onFailed }: {
  main:              maplibregl.Map
  territory:         TerritoryPayload
  year:              number
  position:          number
  onUnauthorizedRef: RefObject<() => void>
  /** Whether the right year's tile URL request failed; false again on leaving. */
  onFailed:          (failed: boolean) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const basemap = STORY_BASEMAP
    if (!container || !basemap) return
    const camera = () => ({ center: main.getCenter(), zoom: main.getZoom(), bearing: main.getBearing(), pitch: main.getPitch() })
    const overlay = new maplibregl.Map({
      container,
      ...camera(),
      interactive:        false,
      attributionControl: false,
      locale:             MAP_LOCALE,
      fadeDuration:       0,
      style:              storyStyle(basemap, territory),
    })
    const follow = () => overlay.jumpTo(camera())
    const onResize = () => {
      overlay.resize()
      follow()
    }
    main.on('move', follow)
    main.on('resize', onResize)
    overlay.once('load', () => setMap(overlay))
    return () => {
      main.off('move', follow)
      main.off('resize', onResize)
      overlay.remove()
    }
  }, [main, territory])

  const failed = useThemeRaster(map, 'uso', String(year), onUnauthorizedRef)

  useEffect(() => {
    onFailed(failed)
    return () => onFailed(false)
  }, [failed, onFailed])

  return (
    <div
      ref={containerRef}
      className="territorios-mapa-canvas territorios-mapa-comparado"
      style={{ clipPath: `inset(0 0 0 ${position}%)` }}
      aria-hidden="true"
    />
  )
}

/**
 * The report's map panel: one MapLibre map for every tab, its zoom buttons and
 * the fullscreen one top right (Figma "Controles do mapa", 19591:12098), the
 * legend bottom left. Fullscreen lays the panel over the whole page, with
 * "Voltar" top left; Voltar and Esc leave it and give the focus back to the
 * fullscreen button.
 */
export default function StoryMap({
  territory, step, legendMarker = null, cooperative = true, onUnauthorized, comparator,
}: StoryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  /** The map once its style has loaded; null before. */
  const [loadedMap, setLoadedMap] = useState<maplibregl.Map | null>(null)
  const ready = loadedMap !== null
  const [fullscreen, setFullscreen] = useState(false)
  // MapLibre stacks this under its zoom buttons, and the fullscreen button
  // renders into it, so the three share one column and the tab order.
  // StoryMap renders on the client only (TerritoriosApp loads it with ssr: false).
  const [controlSlot] = useState(() => {
    const slot = document.createElement('div')
    slot.className = 'maplibregl-ctrl'
    return slot
  })
  const fullscreenButtonRef = useRef<HTMLButtonElement | null>(null)
  const returnFocusRef = useRef(false)

  const territoryRef = useRef(territory)
  const stepRef = useRef(step)
  const onUnauthorizedRef = useRef(onUnauthorized)
  const pendingMoveRef = useRef(false)
  /** `${territory}|${frame}` the camera shows; null before the first framing. */
  const framedRef = useRef<string | null>(null)
  const territoryKey = `${territory.recorteId}/${territory.featureId}`
  /** The divider's place, kept with the territory it was set on: another one opens at 50%. */
  const [split, setSplit] = useState<{ key: string; position: number } | null>(null)
  const position = split?.key === territoryKey ? split.position : COMPARATOR_START
  const [rightFailed, setRightFailed] = useState(false)

  useEffect(() => { territoryRef.current = territory }, [territory])
  useEffect(() => { stepRef.current = step }, [step])
  useEffect(() => { onUnauthorizedRef.current = onUnauthorized }, [onUnauthorized])

  // One map for the whole story: created on mount, never rebuilt per step.
  useEffect(() => {
    const container = containerRef.current
    const basemap = STORY_BASEMAP
    if (!container || !basemap) return
    maplibregl.addProtocol(EE_PROTOCOL, loadEeTile)
    const start = frameBbox(frameOf(stepRef.current), territoryRef.current.bbox)

    const map = new maplibregl.Map({
      container,
      // Starting on the step's view rather than on the default world view
      // spares the basemap requests for zoom 0 around null island.
      bounds: [[start[0], start[1]], [start[2], start[3]]],
      fitBoundsOptions: FIT,
      attributionControl: { compact: true },
      locale: MAP_LOCALE,
      // The page scrolls past the map; a wheel over it must keep scrolling, and
      // so must one finger on a phone, where the map spans the screen's width.
      scrollZoom:      false,
      cooperativeGestures: true,
      dragRotate:      false,
      pitchWithRotate: false,
      touchPitch:      false,
      fadeDuration:    0,
      style: storyStyle(basemap, null),
    })
    map.touchZoomRotate.disableRotation()
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl({ onAdd: () => controlSlot, onRemove: () => controlSlot.remove() }, 'top-right')
    // The frames' legend card spans most of the panel: the attribution opens
    // over it (territorios-mapa.css) only when the visitor asks.
    const attribution = container.querySelector<HTMLElement>('.maplibregl-ctrl-attrib')
    const stopFoldingAttribution = attribution ? keepAttributionFolded(attribution) : () => {}

    map.on('resize', () => {
      if (!pendingMoveRef.current) return
      const bbox = territoryRef.current.bbox
      if (moveTo(map, frameBbox(frameOf(stepRef.current), bbox), false)) {
        pendingMoveRef.current = false
        paintStep(map, stepRef.current, bbox)
      }
    })
    map.once('load', () => setLoadedMap(map))

    mapRef.current = map
    return () => {
      stopFoldingAttribution()
      mapRef.current = null
      map.remove()
    }
  }, [controlSlot])

  // In fullscreen nothing scrolls past the map, so the wheel zooms it rather
  // than scrolling the page hidden under it.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (cooperative && !fullscreen) map.cooperativeGestures.enable()
    else map.cooperativeGestures.disable()
    if (fullscreen) map.scrollZoom.enable()
    else map.scrollZoom.disable()
  }, [cooperative, fullscreen])

  const leaveFullscreen = useCallback(() => {
    returnFocusRef.current = true
    setFullscreen(false)
  }, [])

  // The panel covers the page without trapping the focus: Tab past its last
  // control, or Shift+Tab from "Voltar", leaves fullscreen so the control that
  // takes the focus shows, and the focus stays there.
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    const next = e.relatedTarget
    if (fullscreen && next instanceof Node && !e.currentTarget.contains(next)) setFullscreen(false)
  }

  // After the panel changed size: the map takes the new one, and on the way out
  // the focus goes back to the button that opened it.
  useEffect(() => {
    mapRef.current?.resize()
    if (fullscreen || !returnFocusRef.current) return
    returnFocusRef.current = false
    fullscreenButtonRef.current?.focus()
  }, [fullscreen])

  useEffect(() => {
    if (!fullscreen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') leaveFullscreen()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [fullscreen, leaveFullscreen])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    const geometry = territory.geometry as Polygon | MultiPolygon
    const point = interiorPoint(territory.geometry)
    ;(map.getSource(MASK_SOURCE) as maplibregl.GeoJSONSource).setData(outsideMask(territory.geometry))
    ;(map.getSource(TERRITORY_SOURCE) as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry })
    ;(map.getSource(MARKER_SOURCE) as maplibregl.GeoJSONSource).setData({
      type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [point.lon, point.lat] },
    })
  }, [ready, territory])

  // Territory: the whole Caatinga with the territory filled in. From the stock
  // step on, the territory; on the rain step, its surroundings too.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return

    paintStep(map, step, territory.bbox)
    const territoryId = `${territory.recorteId}/${territory.featureId}`
    const framed = `${territoryId}|${frameOf(step)}`
    if (framedRef.current === framed) return
    const animate = framedRef.current?.startsWith(`${territoryId}|`) ?? false
    framedRef.current = framed
    pendingMoveRef.current = !moveTo(map, frameBbox(frameOf(step), territory.bbox), animate)
  }, [ready, step, territory])

  const themeId = themeOf(step)
  // On the land use tab with the comparator, this map draws the left year and
  // ComparatorMap the right one over it; every other step, its map year.
  const comparing = comparator && themeId === 'uso' ? comparator : null
  const leftFailed = useThemeRaster(loadedMap, themeId, comparing ? String(comparing.left) : undefined, onUnauthorizedRef)
  const unavailable = leftFailed || (comparing !== null && rightFailed)

  return (
    <div className={fullscreen ? 'territorios-mapa territorios-mapa--tela-cheia' : 'territorios-mapa'} onBlur={onBlur}>
      {fullscreen && (
        <button type="button" className="territorios-mapa-voltar" onClick={leaveFullscreen}>
          {UI.mapBack}
        </button>
      )}
      <div ref={containerRef} className="territorios-mapa-canvas" />
      {comparing && loadedMap && (
        <>
          <ComparatorMap
            key={territoryKey}
            main={loadedMap}
            territory={territory}
            year={comparing.right}
            position={position}
            onUnauthorizedRef={onUnauthorizedRef}
            onFailed={setRightFailed}
          />
          <YearComparator
            left={comparing.left}
            right={comparing.right}
            position={position}
            onPosition={(next) => setSplit({ key: territoryKey, position: next })}
            onChange={comparing.onChange}
            shares={comparing.shares}
          />
        </>
      )}
      {themeId && !unavailable && <MapLegend legend={themeLegend(themeId)} marker={legendMarker} />}
      {unavailable && <p className="territorios-mapa-aviso" role="status">{UI.mapUnavailable}</p>}
      {createPortal(
        <button
          ref={fullscreenButtonRef}
          type="button"
          className="territorios-mapa-tela-cheia"
          aria-pressed={fullscreen}
          aria-label={UI.mapFullscreen}
          title={fullscreen ? UI.mapFullscreenExit : UI.mapFullscreen}
          onClick={fullscreen ? leaveFullscreen : () => setFullscreen(true)}
        >
          <img src={fullscreen ? UI_ICONS.fullscreenExit : UI_ICONS.fullscreen} alt="" width={18} height={18} />
        </button>,
        controlSlot,
      )}
    </div>
  )
}
