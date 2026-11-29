'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import maplibregl from 'maplibre-gl'
import { storyStyle } from './storyMapStyle'
import useThemeRaster from './useThemeRaster'
import { STORY_BASEMAP } from '@/config/territorios/basemap'
import { MAP_LOCALE } from '@/config/territorios/storyScript'
import type { TerritoryPayload } from '@/types/territorios'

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
export default function ComparatorMap({ main, territory, year, position, onUnauthorizedRef, onFailed }: {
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
      style:              storyStyle(basemap, 'overlay', territory),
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
