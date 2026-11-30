// Contract of the Territórios storytelling experiment (/territorios).
//
// Shared by the two API routes, the precompute script and the client. The
// story is a sequence of steps over one recorte feature; each theme step is one
// request to /api/territorios/tema and one answer of this shape.

import type { StockReport, TimeSeriesPoint } from '@/types/mapa'

export type ThemeId = 'estoque' | 'fluxo' | 'uso' | 'fogo' | 'chuva'

export type StepId = 'territorio' | ThemeId

/**
 * `no_pixels` is a settled answer (the data has nothing over this territory)
 * and is cached like `available`. `unavailable` is a failure worth retrying
 * and is never cached.
 */
export type ThemeStatus = 'available' | 'no_pixels' | 'unavailable'

/**
 * `point` means the zonal reduction found no pixel with weight and the value
 * is the pixel under an interior point of the territory. `precomputed` means
 * the answer came from config/territorios/precomputed.json.
 */
export type ThemeOrigin = 'zonal' | 'point' | 'precomputed'

export type TerritoryTypeId =
  | 'bioma'
  | 'estado'
  | 'municipio'
  | 'terra_indigena'
  | 'territorio_quilombola'
  | 'assentamento'

type Geometry = { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown }

/**
 * Biome-wide references every step compares the territory with, read from the
 * precomputed biome entry. Each value divides by the same base the territory's
 * value does, so the two sit on one axis.
 */
export interface BiomeReference {
  /** Total reference stock of the biome in t C, computed from the same raster. */
  stockTotalTc: number | null
  /** Reference stock per hectare with stock data, t C/ha (total / report.areaHa). */
  stockDensityTcHa: number | null
  /** Signed net flux 2001-2024 per hectare of GFW forest, Mg CO2e/ha. Negative = removal. */
  fluxPerForestHaMg: number | null
  /** Percent (0..100) of native vegetation, per year. */
  nativeSharePct: { '1985': number; '2025': number } | null
  /** The same share every year, for the chart's Caatinga line. */
  nativeSeries: NativeShareYear[] | null
  /** Percent (0..100) of the region that burned at least once in the fire period. */
  fireBurnedSharePct: number | null
  /** Percent (0..100) of the region per number of years with fire. */
  fireRecurrenceSharesPct: FireRecurrenceShares | null
  /** Mean over the fire period of the region's yearly burned share, percent (0..100). */
  fireAnnualMeanSharePct: number | null
  /** Mean annual rainfall over RAIN_FIRST_YEAR..RAIN_LAST_YEAR (1985-2025), in mm. */
  rainMeanMm: number | null
}

// Inputs of the story's charts. storyValues computes them from a theme answer
// and the biome reference; the chart components only draw them.

/** A value of the territory beside the same value for the whole Caatinga. */
export interface Comparison {
  here:      number
  /** null when the biome has no value, and the marker is left out. */
  reference: number | null
}

export interface StockChart {
  /** t C per hectare. */
  density: Comparison
}

/** The inventory's carbon pools the Estoque tab lists (config/territorios/stockPools.ts). */
export type StockPoolKey = 'solo' | 'aerea' | 'subterranea' | 'serrapilheira' | 'madeiraMorta'

/** A pool's part of a territory's stock, as the Estoque tab's composition shows it. */
export interface StockPart {
  key:      StockPoolKey
  /** "Carbono orgânico do solo". */
  label:    string
  /** Whole percent; the parts of one territory add up to 100 (largest remainder). */
  sharePct: number
  /** The share before rounding, percent (0..100): the bar's segment. */
  exactPct: number
  /** t C. */
  tonnes:   number
}

export interface FluxChart {
  /** The balance's two parcels, Mg CO2e, never negative; null in an answer computed before them. */
  parcels: { removals: number; emissions: number } | null
  /** Percent (0..100) of the area the model counts, its forest extent; null without a region area. */
  countedSharePct: number | null
  /**
   * Mg CO2e per hectare of forest, as magnitudes. null when the territory and
   * the biome went opposite ways, where two lengths on one axis would compare
   * a removal with an emission.
   */
  perForestHa: Comparison | null
}

export interface LandUseChart {
  /** Native vegetation share (0..100) in the first and last years. */
  here:      { from: number; to: number }
  reference: { from: number; to: number } | null
  /** The share every year, here and in the Caatinga; null where its reduction failed. */
  series:    { here: NativeShareYear[] | null; reference: NativeShareYear[] | null }
}

/** Share (0..100) of the region per number of years with fire; adds up to 100. */
export interface FireRecurrenceShares {
  never:     number
  once:      number
  twoToFour: number
  fivePlus:  number
}

export interface FireChart {
  /** Percent (0..100) of the region that burned at least once. */
  burnedShare: Comparison
  /** Burned share (0..100) of the region, every year of the fire period. */
  years: { year: number; sharePct: number }[]
  /** Year with the largest burned area, the earliest on a tie; null when nothing burned. */
  peakYear: number | null
  /** Mean yearly burned share of the Caatinga; null without a reference. */
  referenceMeanPct: number | null
  recurrence: { here: FireRecurrenceShares; reference: FireRecurrenceShares | null }
}

export type RainYearKind = 'seco' | 'normal' | 'chuvoso'

/**
 * The limits of the year classes, from the territory's own years: a third of
 * them fall under `lowMm` (dry), a third over `highMm` (rainy).
 */
export interface RainTerciles {
  lowMm:  number
  highMm: number
}

export interface RainChartData {
  years: { year: number; valueMm: number | null; kind: RainYearKind | null }[]
  /** The territory's own mean over the years measured from 1985 to 2025, which the cards compare the year with. */
  meanMm:         number
  /** The terciles of the same years, which classify them. */
  terciles:       RainTerciles
  highlightYear:  number
  /** Mean annual rainfall: here against the Caatinga. */
  mean: Comparison
}

/** The answer of one step while the story runs: a figure and one short sentence. */
export interface StepAnswer {
  question: string
  /** One sentence, at most about 20 words; the tab's figures are its cards. */
  sentence: string
}

/** Where the territory stands against the Caatinga, in words that judge nothing. */
export type Reading = 'acima' | 'abaixo' | 'perto'

/** Where a territory stands among those of its type by area. */
export interface AreaRank {
  /** 1 for the largest; ties share the better place. */
  position: number
  total:    number
}

/**
 * Indigenous lands, quilombola territories and settlements whose interior
 * point lies inside a territory (spec, "Calls made by the plan" 5).
 */
export interface Communities {
  indigenous: number
  quilombola: number
  settlement: number
}

/** A card under the territory's area: a figure and the words after it. */
export interface Indicator {
  value: string
  text:  string
}

/** GET /api/territorios/territorio?recorte=&feicao= */
export interface TerritoryPayload {
  recorteId:   string
  recorteName: string
  featureId:   string
  featureName: string
  /** State abbreviation, from the layer's contextField. */
  context?:    string
  /**
   * Geodesic area in hectares: inside the biome boundary, except for a
   * municipality, which enters whole past it (clippedToBiome).
   */
  areaHa:      number
  biomaAreaHa: number
  /**
   * Percent of the whole territory inside the biome; null for the biome itself
   * and where the recorte's file does not carry it.
   */
  caatingaSharePct: number | null
  /** Its place among the territories of its type by area; null for the biome. */
  areaRank:    AreaRank | null
  /**
   * The communities inside it, for the bioma, a state and a municipality;
   * null for an indigenous land, a quilombola territory and a settlement.
   */
  communities: Communities | null
  bbox:        [number, number, number, number]
  boundary:    'full' | 'simplified'
  geometry:    Geometry
  biome:       BiomeReference
}

export interface StockThemeData {
  theme:  'estoque'
  report: StockReport
}

export interface FluxThemeData {
  theme: 'fluxo'
  /** Signed net flux 2001-2024 over the GFW forest extent, in Mg CO2e. Negative = removal. */
  totalMgCo2e:  number
  /** Gross emissions 2001-2024, in Mg CO2e, never negative. Absent from answers computed before the chart. */
  emissionsMgCo2e?: number
  /** Gross removals 2001-2024, in Mg CO2, never negative. The balance is emissions minus removals. */
  removalsMgCo2?:   number
  /** Area of the GFW forest extent inside the territory (unmasked pixels), in hectares. */
  forestAreaHa: number
  /**
   * Area of the whole territory weighted by the same reduction, in hectares. The
   * forest share divides by this, not by the geodesic area: a reduction weights
   * edge pixels by coverage, and small polygons come out below their geodesic
   * area (51% and 75% measured in Phase 0), so mixing the two bases skews the share.
   */
  regionAreaHa: number
}

/** Percent (0..100) of a region under native vegetation in one year; null without a mapped pixel. */
export interface NativeShareYear {
  year:     number
  sharePct: number | null
}

export interface LandUseThemeData {
  theme: 'uso'
  /**
   * Every year of LAND_USE_SERIES_YEARS, 1985 to 2025; null when its
   * reduction failed, which leaves the step its two years without the chart.
   */
  series: NativeShareYear[] | null
  /** Area in m² per MapBiomas class code, per year. Only shares are trusted, not the m² total. */
  areas: { '1985': Record<string, number>; '2025': Record<string, number> }
}

export interface FireThemeData {
  theme: 'fogo'
  /** Area of the whole territory weighted by the same reduction, in hectares; every share divides by it. */
  regionAreaHa: number
  /** Area that burned in at least one year of the fire period, in hectares. */
  burnedOnceHa: number
  /** Burned area by number of years with fire, in hectares; the three add up to burnedOnceHa. */
  recurrenceHa: { once: number; twoToFour: number; fivePlus: number }
  /** Burned area of each year of the fire period, in hectares. */
  annual: { year: number; burnedHa: number }[]
}

export interface RainThemeData {
  theme:  'chuva'
  /** Annual rainfall in mm, 1985 to 2024; null for a year with no data. */
  series: TimeSeriesPoint[]
}

export type ThemeData =
  | StockThemeData
  | FluxThemeData
  | LandUseThemeData
  | FireThemeData
  | RainThemeData

/** GET /api/territorios/tema?recorte=&feicao=&tema= */
export interface ThemeResponse {
  recorteId: string
  featureId: string
  theme:     ThemeId
  status:    ThemeStatus
  origin:    ThemeOrigin | null
  /** Reduction scale in metres when it is coarser than the layer's native scale, else null. */
  coarseScaleM: number | null
  data:      ThemeData | null
}

/** Shape of config/territorios/precomputed.json. */
export interface PrecomputedThemeEntry {
  status:       Exclude<ThemeStatus, 'unavailable'>
  coarseScaleM: number | null
  data:         ThemeData | null
}

export interface PrecomputedFile {
  generatedAt: string
  /** Keyed by `${recorteId}|${featureId}`. */
  entries: Record<string, {
    featureName: string
    themes: Partial<Record<ThemeId, PrecomputedThemeEntry>>
  }>
}
