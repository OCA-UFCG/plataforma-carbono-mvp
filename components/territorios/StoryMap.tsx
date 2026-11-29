'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react'
import { createPortal } from 'react-dom'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import '@/app/territorios-mapa.css'
import type { MultiPolygon, Polygon } from 'geojson'
import ComparatorMap from './ComparatorMap'
import MapLegend, { type LegendMarker } from './MapLegend'
import YearComparator, { type ComparatorSide } from './YearComparator'
import {
  MARKER_SOURCE,
  MASK_LAYER,
  MASK_OPACITY,
  MASK_SOURCE,
  TERRITORY_FILL,
  TERRITORY_SOURCE,
  setVisible,
  storyStyle,
} from './storyMapStyle'
import useThemeRaster, { addEeProtocol } from './useThemeRaster'
import { STORY_BASEMAP } from '@/config/territorios/basemap'
import { UI_ICONS } from '@/config/territorios/icons'
import { STORY_THEMES, type TerritoryType } from '@/config/territorios/story'
import { MAP_LOCALE, UI } from '@/config/territorios/storyScript'
import { interiorPoint } from '@/lib/territorios/interiorPoint'
import {
  CAATINGA_BBOX,
  MARKER_BELOW_PX,
  bboxSpanPx,
  frameBbox,
  frameOf,
  territoryLegend,
  themeLegend,
} from '@/lib/territorios/mapStyle'
import { analysedAreaLabel } from '@/lib/territorios/territoryNames'
import { COMPARATOR_START } from '@/lib/territorios/comparator'
import { outsideMask } from '@/lib/outsideMask'
import type { StepId, TerritoryPayload, ThemeId } from '@/types/territorios'

export interface StoryMapProps {
  territory: TerritoryPayload
  /** Names the territory's fill in the Território tab's legend (analysedAreaLabel). */
  type:      TerritoryType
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

/** The rain step shows the surroundings on purpose, so they stay readable. */
const MASK_OPACITY_SURROUNDINGS = 0.25

const FIT = { padding: 32, maxZoom: 13 }
const FLY_MS = 1200

function themeOf(step: StepId): ThemeId | null {
  return STORY_THEMES.some((t) => t.id === step) ? (step as ThemeId) : null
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

function paintStep(map: maplibregl.Map, step: StepId, bbox: Bbox) {
  const overview = step === 'territorio'
  setVisible(map, MASK_LAYER, !overview)
  map.setPaintProperty(MASK_LAYER, 'fill-opacity', frameOf(step) === 'entorno' ? MASK_OPACITY_SURROUNDINGS : MASK_OPACITY)
  setVisible(map, TERRITORY_FILL, overview)
  setVisible(map, MARKER_SOURCE, overview && needsMarker(map, bbox))
}

/**
 * The report's map panel: one MapLibre map for every tab, its zoom buttons and
 * the fullscreen one top right (Figma "Controles do mapa", 19591:12098), the
 * legend bottom left. Fullscreen lays the panel over the whole page, with
 * "Voltar" top left; Voltar and Esc leave it and give the focus back to the
 * fullscreen button.
 */
export default function StoryMap({
  territory, type, step, legendMarker = null, cooperative = true, onUnauthorized, comparator,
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
    addEeProtocol()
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
      style: storyStyle(basemap, 'main'),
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
  // The Território tab fills the territory in, and names that fill (Figma 19591:12020).
  const legend = themeId ? themeLegend(themeId) : territoryLegend(analysedAreaLabel(territory, type))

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
      {!unavailable && <MapLegend legend={legend} marker={legendMarker} />}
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
