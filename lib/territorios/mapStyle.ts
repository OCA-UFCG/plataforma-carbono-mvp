// What the Territórios story map draws: the tile request of each theme, its
// legend and the framing of each step.
//
// Land use, fire and flux take the story's own palette
// (config/territorios/palette.ts), so the raster paints the classes of the chart
// beside it in the chart's colors; stock and rain keep the layer's visParams.
// The WebSIG reads config/mapa/layers.json directly and never sees these.

import appConfig from '@/config/mapa/layers.json'
import { LAND_USE_GROUPS, landUseGroupOf } from '@/config/territorios/landUseGroups'
import { FIRE_COLORS, FLUX_COLORS, STEP_COLORS } from '@/config/territorios/palette'
import { storyTheme } from '@/config/territorios/story'
import { CHART_SCRIPT } from '@/config/territorios/storyScript'
import type { GeeAssetConfig } from '@/lib/mapa/geeImage'
import type { RasterLayerConfig } from '@/types/mapa'
import type { StepId, ThemeId } from '@/types/territorios'

type Bbox = [number, number, number, number]

export interface VisParams {
  min:     number
  max:     number
  palette: string[]
}

/** Body of POST /api/gee/tile. */
export interface TileRequest {
  asset:         GeeAssetConfig
  temporalDate?: string
  visParams:     VisParams
  classify?:     NonNullable<RasterLayerConfig['gee']>['classify']
}

export interface ThemeRaster {
  request: TileRequest
  /** 0..1 */
  opacity: number
  /** Nearest for the class maps, whose classes must not blend into colors no chart shows. */
  resampling: 'nearest' | 'linear'
}

export interface LegendItem {
  label: string
  color: string
}

/**
 * A ramp carries its ends twice: as printed under it, and as numbers, so a
 * value can be placed on it (MapLegend's marker).
 */
export type Legend =
  | { kind: 'classes'; items: LegendItem[] }
  | { kind: 'ramp'; title: string; palette: string[]; min: string; max: string; minValue: number; maxValue: number }

export function storyLayer(themeId: ThemeId): RasterLayerConfig {
  const id = storyTheme(themeId).layerId
  const layer = (appConfig.layers as RasterLayerConfig[]).find((l) => l.id === id)
  if (!layer?.gee?.asset) throw new Error(`Layer ${id} has no Earth Engine asset`)
  return layer
}

/** One color per MapBiomas code, 0 to the layer's max: the color of the code's group. */
export function landUsePalette(maxCode: number): string[] {
  return Array.from({ length: maxCode + 1 }, (_, code) => landUseGroupOf(code).color)
}

/** Highest number of years with fire, 1985 to 2023. */
const FIRE_MAX_YEARS = 39

/**
 * One color per number of years with fire, 1 to FIRE_MAX_YEARS: the class of
 * the recurrence chart. With min 1 and max 39, value n paints entry n - 1.
 */
export function firePalette(): string[] {
  return Array.from({ length: FIRE_MAX_YEARS }, (_, i) => {
    const years = i + 1
    return years === 1 ? FIRE_COLORS.once : years <= 4 ? FIRE_COLORS.twoToFour : FIRE_COLORS.fivePlus
  })
}

/**
 * Half-width of the band around zero where the two flux colors blend. The
 * pixel holds a 2001-2024 total in Mg CO2e/ha, tens of units away from zero.
 */
const FLUX_SPLIT = 0.001

function themeVisParams(themeId: ThemeId, layer: RasterLayerConfig): VisParams {
  switch (themeId) {
    case 'uso': {
      const maxCode = layer.gee?.visParams?.max ?? 0
      return { min: 0, max: maxCode, palette: landUsePalette(maxCode) }
    }
    case 'fogo':
      return { min: 1, max: FIRE_MAX_YEARS, palette: firePalette() }
    case 'fluxo':
      return { min: -FLUX_SPLIT, max: FLUX_SPLIT, palette: [FLUX_COLORS.removal, FLUX_COLORS.emission] }
    default: {
      const vis = layer.gee?.visParams
      return { min: vis?.min ?? 0, max: vis?.max ?? 1, palette: vis?.palette ?? [] }
    }
  }
}

const CLASS_MAPS: ThemeId[] = ['uso', 'fogo', 'fluxo']

/**
 * The tile request of a theme. `year` overrides the step's map year (land use
 * shows 1985 on request).
 *
 * No clipId: the Earth Engine tile clipped to the full-detail biome outline
 * took 4.4 s against 1.4 s without it (measured 2026-09-28), and the slow tiles
 * are what ran into HTTP 429. The map dims everything outside the territory,
 * and inside it the raster covers what the theme measures: every recorte but
 * the municipalities is clipped to the biome, and a municipality's figures
 * include its part outside it (clippedToBiome).
 */
export function themeRaster(themeId: ThemeId, year?: string): ThemeRaster {
  const layer = storyLayer(themeId)
  const mapYear = year ?? storyTheme(themeId).mapYear
  const classMap = CLASS_MAPS.includes(themeId)
  const asset: GeeAssetConfig = { ...layer.gee!.asset }

  return {
    request: {
      asset,
      temporalDate: mapYear ? `${mapYear}-01-01` : undefined,
      visParams:    themeVisParams(themeId, layer),
      // A class palette is indexed by the raw code; Jenks would renumber the
      // pixels 1..N and paint them with the first N colors.
      classify:     classMap ? undefined : layer.gee?.classify,
    },
    // Full opacity keeps the class colors those of the chart.
    opacity:    classMap ? 1 : layer.opacity / 100,
    resampling: classMap ? 'nearest' : 'linear',
  }
}

/** Client cache key: the whole body, so a palette or a year never reuses another's URL. */
export function tileRequestKey(request: TileRequest): string {
  return JSON.stringify(request)
}

const RAMP_TITLE: Partial<Record<ThemeId, (year: string | null) => string>> = {
  estoque: () => 't de carbono por hectare',
  chuva:   (year) => (year ? `mm de chuva em ${year}` : 'mm de chuva por ano'),
}

const legendNumber = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 0 })

export function themeLegend(themeId: ThemeId): Legend {
  const layer = storyLayer(themeId)
  const item = (label: string, color: string): LegendItem => ({ label, color })

  switch (themeId) {
    case 'uso': {
      // The groups that paint at least one class of the layer, in the chart's order.
      const painted = new Set((layer.classes ?? []).map((c) => landUseGroupOf(c.value).id))
      return {
        kind:  'classes',
        items: LAND_USE_GROUPS.filter((g) => painted.has(g.id)).map((g) => item(g.label, g.color)),
      }
    }
    case 'fogo':
      // "Nunca queimou" is left out: the map does not paint it.
      return {
        kind:  'classes',
        items: [
          item('1 vez', FIRE_COLORS.once),
          item('2 a 4 vezes', FIRE_COLORS.twoToFour),
          item('5 vezes ou mais', FIRE_COLORS.fivePlus),
        ],
      }
    case 'fluxo': {
      // The two classes as the balance's tag names them.
      const { removal, emission } = CHART_SCRIPT.fluxo.tag
      return {
        kind:  'classes',
        items: [item(removal, FLUX_COLORS.removal), item(emission, FLUX_COLORS.emission)],
      }
    }
    default: {
      const vis = themeVisParams(themeId, layer)
      return {
        kind:    'ramp',
        title:   RAMP_TITLE[themeId]?.(storyTheme(themeId).mapYear) ?? layer.unit ?? '',
        palette: vis.palette,
        min:      legendNumber(vis.min),
        max:      legendNumber(vis.max),
        minValue: vis.min,
        maxValue: vis.max,
      }
    }
  }
}

/**
 * The Território tab's legend (Figma 19591:12020): the one class its map
 * fills, the territory in the tab's color, named by analysedAreaLabel as the
 * A4 sheet names it. "Fora da Caatinga" is left out: the map does not paint it.
 */
export function territoryLegend(label: string): Legend {
  return { kind: 'classes', items: [{ label, color: STEP_COLORS.territorio }] }
}

/** Bounding box of the simplified biome outline the map draws (limite_caatinga_clip.geojson). */
export const CAATINGA_BBOX: Bbox = [-45.07658, -16.71049, -35.07258, -2.74849]

/**
 * Narrowest view of the rain step, in degrees: CHIRPS cells are 0.05°, so the
 * view holds at least 30 of them across, where a small municipality alone
 * would sit on one or two.
 */
export const RAIN_MIN_SPAN_DEG = 1.5

export type Frame = 'bioma' | 'territorio' | 'entorno'

export function frameOf(step: StepId): Frame {
  if (step === 'territorio') return 'bioma'
  if (step === 'chuva') return 'entorno'
  return 'territorio'
}

export function frameBbox(frame: Frame, territoryBbox: Bbox): Bbox {
  if (frame === 'bioma') return CAATINGA_BBOX
  if (frame === 'territorio') return territoryBbox
  const [minX, minY, maxX, maxY] = territoryBbox
  const [x0, x1] = widen(minX, maxX)
  const [y0, y1] = widen(minY, maxY)
  return [x0, y0, x1, y1]
}

function widen(lo: number, hi: number): [number, number] {
  if (hi - lo >= RAIN_MIN_SPAN_DEG) return [lo, hi]
  const center = (lo + hi) / 2
  return [center - RAIN_MIN_SPAN_DEG / 2, center + RAIN_MIN_SPAN_DEG / 2]
}

const mercatorY = (lat: number) => {
  const r = (lat * Math.PI) / 180
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2
}

/** Larger side of a bbox on screen, in CSS pixels, at a MapLibre zoom (512 px world at zoom 0). */
export function bboxSpanPx(bbox: Bbox, zoom: number): number {
  const world = 512 * 2 ** zoom
  const dx = ((bbox[2] - bbox[0]) / 360) * world
  const dy = Math.abs(mercatorY(bbox[1]) - mercatorY(bbox[3])) * world
  return Math.max(dx, dy)
}

/** Below this size on screen a territory shows as a dot on the biome view. */
export const MARKER_BELOW_PX = 32
