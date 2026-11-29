// The style the Territórios story's maps share (StoryMap and its comparator's
// ComparatorMap): the ids of their sources and layers, their colors and the
// layers under the theme raster.

import type { MultiPolygon, Polygon } from 'geojson'
import type { LayerSpecification, Map as MaplibreMap, StyleSpecification } from 'maplibre-gl'
import { MARK_OUTLINE_COLOR, STEP_COLORS } from '@/config/territorios/palette'
import { vectorDataUrl } from '@/lib/mapa/vectorDataUrl'
import { outsideMask } from '@/lib/outsideMask'
import type { Basemap } from '@/types/mapa'
import type { TerritoryPayload } from '@/types/territorios'

export const THEME_SOURCE = 'tema'
export const THEME_LAYER = 'tema-raster'
export const MASK_SOURCE = 'mascara'
export const MASK_LAYER = 'mascara-preenchimento'
const BIOME_SOURCE = 'bioma'
export const TERRITORY_SOURCE = 'territorio'
export const TERRITORY_FILL = 'territorio-preenchimento'
export const MARKER_SOURCE = 'territorio-ponto'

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

export const MASK_OPACITY = 0.45

const EMPTY_COLLECTION = { type: 'FeatureCollection' as const, features: [] }

/**
 * The style of the story's maps, the theme raster aside: the basemap, the mask
 * outside the territory, the biome's outline and the territory's.
 *
 * 'main', the report's map, starts empty and fills the territory in as it
 * loads, with the fill and the dot of the overview hidden. 'overlay', the
 * comparator's second map (ComparatorMap), is made for one territory on the
 * land use tab, so it takes the territory's geometry and only what that tab
 * shows. It is opaque, the panel's color under its basemap, so the left year
 * never shows through its side while its own tiles load; its basemap comes
 * mostly from the browser's cache.
 */
export function storyStyle(
  basemap: Basemap,
  ...[variant, territory]: ['main'] | ['overlay', TerritoryPayload]
): StyleSpecification {
  const geometry = territory?.geometry as Polygon | MultiPolygon | undefined
  const style: StyleSpecification = {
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
  if (variant === 'overlay') {
    const background: LayerSpecification = { id: 'fundo', type: 'background', paint: { 'background-color': PANEL_COLOR } }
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

export function setVisible(map: MaplibreMap, layerId: string, visible: boolean) {
  if (map.getLayer(layerId)) map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
}
