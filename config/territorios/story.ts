// Structure of the Territórios story: the territory types on the opening
// cards, the theme steps and the fixed facts every layer of the story shares.
// The sentences themselves live in storyScript.ts.

import appConfig from '@/config/mapa/layers.json'
import type { LayerConfig } from '@/types/mapa'
import type { StepId, TerritoryTypeId, ThemeId } from '@/types/territorios'

export interface TerritoryType {
  id:        TerritoryTypeId
  /** Plural, capitalized as the layer names it. */
  label:     string
  /** Singular, for the type cards and the screen subtitle. */
  unitLabel: string
  /** Vector layer id in config/mapa/layers.json. */
  recorteId: string
  /** The type card's photo, a 2x crop of its 405x202 frame (Figma 19254:37356). */
  image:     string
  /** Lowercase plural for "{n} municípios com área na Caatinga"; null when there is no search. */
  plural:         string | null
  searchQuestion: string | null
}

export const BIOMA_RECORTE_ID = 'bioma'
/** slug('Bioma Caatinga'), the single feature of the biome recorte. */
export const BIOMA_FEATURE_ID = 'bioma-caatinga'

export const TERRITORY_TYPES: TerritoryType[] = [
  {
    id: 'bioma', label: 'Bioma', unitLabel: 'Bioma', recorteId: BIOMA_RECORTE_ID,
    image: '/images/territorios/bioma.webp', plural: null, searchQuestion: null,
  },
  {
    id: 'estado', label: 'Estado', unitLabel: 'Estado', recorteId: 'estados',
    image: '/images/territorios/estado.webp', plural: 'estados', searchQuestion: 'Qual estado?',
  },
  {
    id: 'municipio', label: 'Município', unitLabel: 'Município', recorteId: 'municipios',
    image: '/images/territorios/municipio.webp', plural: 'municípios', searchQuestion: 'Qual município?',
  },
  {
    id: 'terra_indigena', label: 'Terras Indígenas', unitLabel: 'Terra Indígena', recorteId: 'terras_indigenas',
    image: '/images/territorios/terra-indigena.webp', plural: 'terras indígenas', searchQuestion: 'Qual terra indígena?',
  },
  {
    id: 'territorio_quilombola', label: 'Territórios Quilombolas', unitLabel: 'Território Quilombola', recorteId: 'quilombolas',
    image: '/images/territorios/territorio-quilombola.webp', plural: 'territórios quilombolas', searchQuestion: 'Qual território quilombola?',
  },
  {
    id: 'assentamento', label: 'Assentamentos', unitLabel: 'Assentamento', recorteId: 'assentamentos',
    image: '/images/territorios/assentamento.webp', plural: 'assentamentos', searchQuestion: 'Qual assentamento?',
  },
]

export function territoryTypeByRecorte(recorteId: string): TerritoryType | undefined {
  return TERRITORY_TYPES.find((t) => t.recorteId === recorteId)
}

const WHOLE_RECORTES = new Set(
  (appConfig.layers as LayerConfig[])
    .filter((l) => l.type === 'vector' && l.clippedToBiome === false)
    .map((l) => l.id),
)

/**
 * False for a type whose recorte is kept whole past the biome edge
 * (`clippedToBiome` in layers.json): its area and figures include the part
 * outside the Caatinga, so they are neither "na Caatinga" nor a share of it.
 */
export function clippedToBiome(type: TerritoryType): boolean {
  return !WHOLE_RECORTES.has(type.recorteId)
}

export interface StoryTheme {
  id:        ThemeId
  /** Raster layer id in config/mapa/layers.json. */
  layerId:   string
  railLabel: string
  /** Year of the map on this step; null for a static layer. */
  mapYear:   string | null
}

// The order of the steps and the tabs: the conditions of the place first
// (rain, land use, fire), then the carbon they shape.
export const STORY_THEMES: StoryTheme[] = [
  { id: 'chuva',   layerId: 'chirps3_pr',      railLabel: 'Chuva',        mapYear: '2025' },
  { id: 'uso',     layerId: 'lulc_mapbiomas',  railLabel: 'Uso da terra', mapYear: '2025' },
  { id: 'fogo',    layerId: 'fogo_frequencia', railLabel: 'Fogo',         mapYear: '2023' },
  { id: 'estoque', layerId: 'estoque_carbono', railLabel: 'Estoque',      mapYear: null },
  { id: 'fluxo',   layerId: 'gfw_netflux',     railLabel: 'Fluxo',        mapYear: null },
]

export const STEPS: StepId[] = ['territorio', 'chuva', 'uso', 'fogo', 'estoque', 'fluxo']

export const STEP_LABELS: Record<StepId, string> = {
  territorio: 'Território',
  chuva:      'Chuva',
  uso:        'Uso da terra',
  fogo:       'Fogo',
  estoque:    'Estoque',
  fluxo:      'Fluxo',
}

/**
 * The Glossário term each tab opens (Figma 19591:17345). null where the
 * handoff names a term the Glossário does not have yet, "Bioma Caatinga" and
 * "Queimadas": the link then opens the Glossário on its first term.
 */
export const GLOSSARY_SLUGS: Record<StepId, string | null> = {
  territorio: null,
  chuva:      'fotossintese',
  uso:        'degradacao',
  fogo:       null,
  estoque:    'estoque-de-carbono',
  fluxo:      'fluxos-de-carbono',
}

export function storyTheme(id: ThemeId): StoryTheme {
  const theme = STORY_THEMES.find((t) => t.id === id)
  if (!theme) throw new Error(`Unknown theme ${id}`)
  return theme
}

// Facts measured against the assets on 2026-09-16 (see the plan's Phase 0).

/**
 * Above this area the 30 m flux reduction runs into the 60 s Earth Engine
 * deadline (Bahia took 39 s and 60 s); at 100 m it took 8.9 s and the total
 * moved 0.04%.
 */
export const FLUX_COARSE_ABOVE_HA = 15_000_000
export const FLUX_COARSE_SCALE_M = 100
/** The two parcels of the net flux (Harris et al., 2021): what the trees lançaram and what they tiraram. */
export const FLUX_EMISSIONS_LAYER_ID = 'gfw_emissions'
export const FLUX_REMOVALS_LAYER_ID = 'gfw_removals'

/**
 * Below this area the rain series is read at a point from the start: one
 * CHIRPS cell, 0.05° or about 3,100 ha. Below it the zonal series came back
 * empty or ran out of Earth Engine memory (13 ha and 25 ha settlements,
 * 2026-09-28, CHIRPS v2.0, whose grid v3 keeps). Either way the empty series
 * falls back to the other one (computeTheme.ts): the point above the threshold,
 * the mean below it, for a coastal territory whose interior point is over the
 * sea.
 */
export const RAIN_POINT_BELOW_HA = 3_100

/**
 * The first year of MapBiomas and the last whole one, as the rain step shows
 * it: the step's figures read their areas (keyed '1985' and '2025').
 */
export const LAND_USE_FIRST_YEAR = 1985
export const LAND_USE_LAST_YEAR = 2025
/**
 * Every year from the first to the last: the yearly series, the years the map's
 * comparator offers and so the land use tiles served without a session
 * (lib/territorios/storyTiles.ts).
 */
export const LAND_USE_SERIES_YEARS: readonly number[] = Array.from(
  { length: LAND_USE_LAST_YEAR - LAND_USE_FIRST_YEAR + 1 },
  (_, i) => LAND_USE_FIRST_YEAR + i,
)
export const RAIN_FIRST_YEAR = 1985
/** The rain step shows the last whole year, the one before the current. */
export const RAIN_LAST_YEAR = 2025

/** MapBiomas Fogo collection 3: frequency and annual burned area, 1985 to 2023. */
export const FIRE_FIRST_YEAR = 1985
export const FIRE_LAST_YEAR = 2023
/**
 * Annual burned area, one band per year (burned_area_YYYY), 1 where the pixel
 * burned that year and masked elsewhere. Not a layer of the WebSIG: only
 * computeTheme reads it, on the server, so it needs no allowlist entry.
 */
export const FIRE_ANNUAL_ASSET =
  'projects/mapbiomas-public/assets/brazil/fire/collection3/mapbiomas_fire_collection3_annual_burned_v1'
