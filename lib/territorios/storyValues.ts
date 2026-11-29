// Numbers of the Territórios story: what each theme response measures, how the
// sentences print it in pt-BR, and the chart inputs that set it beside the
// whole Caatinga.
//
// Pure on purpose, like lib/mapa/reportNarrative.ts: no Earth Engine and no
// clock, so every rule a sentence rests on (which year had the most fire, how a
// rain year is classed, where "perto" ends) is under a unit test.
//
// Only shares are read from the m² a reduction returns: Earth Engine weights
// the pixels on a polygon's edge, and on small territories measured on
// 2026-09-16 the class areas added up to 51% and 75% of the real area.

import {
  LAND_USE_GROUPS,
  UNCLASSIFIED_GROUP_ID,
  landUseGroupOf,
} from '@/config/territorios/landUseGroups'
import { STOCK_POOLS } from '@/config/territorios/stockPools'
import {
  FIRE_FIRST_YEAR,
  FIRE_LAST_YEAR,
  LAND_USE_FIRST_YEAR,
  LAND_USE_LAST_YEAR,
  RAIN_FIRST_YEAR,
  RAIN_LAST_YEAR,
} from '@/config/territorios/story'
import { describeFlux } from '@/lib/mapa/carbonFlux'
import { numero } from '@/lib/mapa/format'
import type { StockReport, TimeSeriesPoint } from '@/types/mapa'
import type {
  FireChart,
  FireRecurrenceShares,
  FireThemeData,
  FluxChart,
  FluxThemeData,
  LandUseChart,
  LandUseThemeData,
  RainChartData,
  RainTerciles,
  RainYearKind,
  Reading,
  StockChart,
  StockPart,
  TerritoryPayload,
} from '@/types/territorios'

// Formatting for the visitor. Figures follow one rule: whole from 10 up, one
// decimal below, and a positive value too small to print never reads as zero.
// Adapted from `adaptive`, `hectares` and `quantity` of lib/mapa/results/format.ts
// in commit c5eab2a (the Resultados tab), with "mil t" and "milhões de t" in
// place of kt and Mt.

/** A figure and its unit, printed apart as the big number of a step. */
export interface Parts {
  value: string
  unit:  string
}

export function joinParts(parts: Parts): string {
  return `${parts.value} ${parts.unit}`
}

/** Rounded to the precision `formatNumber` prints. */
export function printedValue(n: number): number {
  return n >= 10 ? Math.round(n) : Math.round(n * 10) / 10
}

/** A magnitude: "46", "8,5", "menos de 0,1". The sign is dropped. */
export function formatNumber(n: number): string {
  const a = Math.abs(n)
  if (!(a > 0)) return '0'
  if (a < 0.1) return `menos de ${numero(0.1)}`
  // 9.96 prints as "10", not "10,0".
  return printedValue(a) >= 10 ? numero(a, 0) : numero(a, 1)
}

/** `pct` is a percent, 0..100: "46%", "2,5%", "menos de 0,1%". */
export function formatPercent(pct: number): string {
  return `${formatNumber(pct)}%`
}

/**
 * A share as a card's figure, its "%" printed apart: "57", "6,1", "< 0,1"
 * for a positive share below 0,1.
 */
export function shareFigure(pct: number): string {
  return pct > 0 && pct < 0.1 ? '< 0,1' : formatNumber(pct)
}

/** Hectares below 10 km², square kilometres from there on. */
export function areaParts(ha: number): Parts {
  if (!(ha > 0)) return { value: '0', unit: 'ha' }
  if (ha < 1) return { value: 'menos de 1', unit: 'ha' }
  if (ha < 10) return { value: formatNumber(ha), unit: 'ha' }
  if (Math.round(ha) < 1_000) return { value: numero(ha, 0), unit: 'ha' }
  return { value: numero(ha / 100, 0), unit: 'km²' }
}

export function formatArea(ha: number): string {
  return joinParts(areaParts(ha))
}

const TONNE_SCALES = [
  { size: 1,   one: 't',           many: 't' },
  { size: 1e3, one: 'mil t',       many: 'mil t' },
  { size: 1e6, one: 'milhão de t', many: 'milhões de t' },
  { size: 1e9, one: 'bilhão de t', many: 'bilhões de t' },
]

const scaledNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/**
 * A mass in tonnes, at most three significant digits once it is large:
 * "812 t", "462 mil t", "2,7 milhões de t", "1,6 bilhão de t". The sign is
 * dropped. The unit is singular below 2, as pt-BR writes "1,5 milhão".
 */
export function tonnesParts(t: number): Parts {
  const a = Math.abs(t)
  if (!(a > 0)) return { value: '0', unit: 't' }
  if (a < 1) return { value: 'menos de 1', unit: 't' }

  const { index, v } = tonneScale(a)
  const scale = TONNE_SCALES[index]
  const value = index === 0 ? numero(v, 0) : v >= 10 ? numero(v, 0) : scaledNumber.format(printedValue(v))
  return { value, unit: printedValue(v) < 2 ? scale.one : scale.many }
}

/** The scale of TONNE_SCALES a mass of at least 1 t prints in, and the mass in it. */
function tonneScale(a: number): { index: number; v: number } {
  let index = 0
  while (index < TONNE_SCALES.length - 1 && a >= TONNE_SCALES[index + 1].size) index++
  // 999,700 t would print as "1.000 mil t"; one scale up it is "1 milhão de t".
  if (index < TONNE_SCALES.length - 1 && printedValue(a / TONNE_SCALES[index].size) >= 1_000) index++
  return { index, v: a / TONNE_SCALES[index].size }
}

/**
 * A mass as the Estoque tab's composition table prints it, under the
 * column "Toneladas" (Figma 19591:12689, 19591:13583): the scale word of
 * tonnesParts without its "t", and millions and billions with one decimal
 * below 100, the ",0" kept ("124 milhões", "60,6 milhões", "9,0 milhões",
 * "1,4 milhão", singular below 2 as printed). Thousands and plain tonnes
 * read as tonnesParts prints them ("742 mil", "94 mil", "812").
 */
export function tonnesFigure(t: number): string {
  const a = Math.abs(t)
  if (a >= 1) {
    const { index, v } = tonneScale(a)
    const scale = TONNE_SCALES[index]
    const tenths = Math.round(v * 10) / 10
    if (scale.size >= 1e6 && tenths < 100) {
      return `${numero(tenths, 1)} ${(tenths < 2 ? scale.one : scale.many).replace(/ de t$/, '')}`
    }
  }
  const { value, unit } = tonnesParts(t)
  const word = unit.replace(/( de)? ?t$/, '')
  return word ? `${value} ${word}` : value
}

// Territory

export function biomeAreaSharePct(territory: TerritoryPayload): number {
  return territory.biomaAreaHa > 0 ? (territory.areaHa / territory.biomaAreaHa) * 100 : 0
}

// Flux

export interface FluxMetrics {
  /** 'neutral' also when the total rounds to zero at the printed precision. */
  direction:     'emission' | 'removal' | 'neutral'
  /** Never negative. */
  magnitudeMg:   number
  perForestHaMg: number
  /** null when the answer carries no region area to divide by. */
  forestSharePct: number | null
}

/** Null when GFW maps no forest in the territory. */
export function fluxMetrics(data: FluxThemeData): FluxMetrics | null {
  if (!(data.forestAreaHa > 0) || !Number.isFinite(data.totalMgCo2e)) return null

  const flux = describeFlux(data.totalMgCo2e)
  // A total that rounds to 0 t would state a direction the printed number cannot show.
  const neutral = flux.direction === 'neutral' || numero(flux.magnitude, 0) === numero(0, 0)
  const direction = neutral ? 'neutral' : (flux.direction as 'emission' | 'removal')

  return {
    direction,
    magnitudeMg:    neutral ? 0 : flux.magnitude,
    perForestHaMg:  neutral ? 0 : flux.magnitude / data.forestAreaHa,
    forestSharePct: data.regionAreaHa > 0 ? Math.min(100, (data.forestAreaHa / data.regionAreaHa) * 100) : null,
  }
}

// Land use

export interface GroupShare {
  id:       string
  label:    string
  color:    string
  sharePct: number
}

/**
 * Share of each group, in LAND_USE_GROUPS order. Groups with no area stay in,
 * so the 1985 and 2024 bars line up; "outros" only shows up when
 * something falls in it. Empty when the areas add up to nothing.
 */
export function landUseGroupShares(areas: Record<string, number>): GroupShare[] {
  const byGroup = new Map<string, number>()
  let total = 0
  for (const [code, m2] of Object.entries(areas)) {
    if (!(m2 > 0)) continue
    const group = landUseGroupOf(Number(code))
    byGroup.set(group.id, (byGroup.get(group.id) ?? 0) + m2)
    total += m2
  }
  if (total <= 0) return []

  return LAND_USE_GROUPS
    .map((g) => ({ id: g.id, label: g.label, color: g.color, sharePct: ((byGroup.get(g.id) ?? 0) / total) * 100 }))
    .filter((g) => g.id !== UNCLASSIFIED_GROUP_ID || g.sharePct > 0)
}

const NATIVE_GROUP_IDS = new Set(LAND_USE_GROUPS.filter((g) => g.native).map((g) => g.id))

// Fire

/** Burned area of each year of the fire period; a year missing from the answer is 0 ha. */
function fireYears(data: FireThemeData): { year: number; burnedHa: number }[] {
  const byYear = new Map(data.annual.map((a) => [a.year, a.burnedHa]))
  const out: { year: number; burnedHa: number }[] = []
  for (let year = FIRE_FIRST_YEAR; year <= FIRE_LAST_YEAR; year++) {
    const ha = byYear.get(year)
    out.push({ year, burnedHa: typeof ha === 'number' && ha > 0 ? ha : 0 })
  }
  return out
}

/** Year with the largest burned area, the earliest on a tie; null when nothing burned. */
export function firePeakYear(data: FireThemeData): number | null {
  let peak: { year: number; burnedHa: number } | null = null
  for (const y of fireYears(data)) {
    if (y.burnedHa > 0 && (peak === null || y.burnedHa > peak.burnedHa)) peak = y
  }
  return peak?.year ?? null
}

// Rain

export interface RainComparison {
  /** 'near' only on the mean itself, or without a mean to compare with. */
  direction: 'above' | 'below' | 'near'
  /** Distance from the mean, as a percent of it; never negative. */
  pct:       number
}

/** A year's rainfall against the mean; the class comes from the terciles (rainKind). */
export function rainComparison(valueMm: number, meanMm: number): RainComparison {
  if (!(meanMm > 0) || valueMm === meanMm) return { direction: 'near', pct: 0 }
  const pct = (Math.abs(valueMm - meanMm) / meanMm) * 100
  return { direction: valueMm > meanMm ? 'above' : 'below', pct }
}

// Bases of the comparison with the Caatinga. Each value here is what both the
// territory's chart and the biome reference (lib/territorios/themeService.ts)
// divide by, so the two land on one axis; tests/lib/territoriosThemeService.test.ts
// runs the biome's own answers through the charts and expects here = reference.

/** Reference stock per hectare with stock data, t C/ha; null without stock. */
export function stockDensity(report: StockReport): number | null {
  return report.totalTc > 0 && report.areaHa > 0 ? report.totalTc / report.areaHa : null
}

/** Percent (0..100) of the region inside the GFW forest extent; null without a region area. */
export function forestSharePct(data: FluxThemeData): number | null {
  if (!(data.regionAreaHa > 0) || !(data.forestAreaHa >= 0)) return null
  return Math.min(100, (data.forestAreaHa / data.regionAreaHa) * 100)
}

/** Signed Mg CO2e per hectare of GFW forest, negative for a removal; null without forest. */
export function fluxPerForestHa(data: FluxThemeData): number | null {
  if (!(data.forestAreaHa > 0) || !Number.isFinite(data.totalMgCo2e)) return null
  return data.totalMgCo2e / data.forestAreaHa
}

/** Native vegetation share (0..100) of one year's class areas; null when they add up to nothing. */
export function nativeSharePct(areas: Record<string, number> | undefined): number | null {
  if (!areas) return null
  const shares = landUseGroupShares(areas)
  if (!shares.length) return null
  return shares.filter((g) => NATIVE_GROUP_IDS.has(g.id)).reduce((sum, g) => sum + g.sharePct, 0)
}

const pctOf = (ha: number, regionHa: number) => Math.min(100, Math.max(0, (ha / regionHa) * 100))

/** Percent (0..100) of the region that burned at least once; null without a region area. */
export function fireBurnedSharePct(data: FireThemeData): number | null {
  if (!(data.regionAreaHa > 0)) return null
  return pctOf(data.burnedOnceHa, data.regionAreaHa)
}

/** Percent (0..100) of the region per number of years with fire, "never" being the rest. */
export function fireRecurrenceSharesPct(data: FireThemeData): FireRecurrenceShares | null {
  if (!(data.regionAreaHa > 0)) return null
  const { once, twoToFour, fivePlus } = data.recurrenceHa
  const shares = {
    once:      pctOf(once, data.regionAreaHa),
    twoToFour: pctOf(twoToFour, data.regionAreaHa),
    fivePlus:  pctOf(fivePlus, data.regionAreaHa),
  }
  return { never: Math.max(0, 100 - shares.once - shares.twoToFour - shares.fivePlus), ...shares }
}

/** Burned share (0..100) of the region, every year of the fire period; null without a region area. */
export function fireAnnualSharesPct(data: FireThemeData): { year: number; sharePct: number }[] | null {
  if (!(data.regionAreaHa > 0)) return null
  return fireYears(data).map((y) => ({ year: y.year, sharePct: pctOf(y.burnedHa, data.regionAreaHa) }))
}

/** Mean of the yearly burned shares (0..100) over the fire period; null without a region area. */
export function fireAnnualMeanSharePct(data: FireThemeData): number | null {
  const years = fireAnnualSharesPct(data)
  if (!years) return null
  return years.reduce((total, y) => total + y.sharePct, 0) / years.length
}

function rainYear(point: TimeSeriesPoint): number {
  return Number(point.date.slice(0, 4))
}

/** Annual rainfall from RAIN_FIRST_YEAR to RAIN_LAST_YEAR, missing years left out. */
function rainYearValues(series: TimeSeriesPoint[]): number[] {
  return series
    .filter((p) => rainYear(p) >= RAIN_FIRST_YEAR && rainYear(p) <= RAIN_LAST_YEAR)
    .map((p) => p.value)
    .filter((v): v is number => v !== null && Number.isFinite(v))
}

/** Mean annual rainfall from RAIN_FIRST_YEAR to RAIN_LAST_YEAR, missing years left out; null with none. */
export function rainMeanMm(series: TimeSeriesPoint[]): number | null {
  const values = rainYearValues(series)
  return values.length ? values.reduce((total, v) => total + v, 0) / values.length : null
}

/** Value at quantile `q` of ascending values, interpolated between neighbours (R's type 7). */
function quantile(sorted: number[], q: number): number {
  const at = (sorted.length - 1) * q
  const below = Math.floor(at)
  const above = Math.ceil(at)
  return sorted[below] + (sorted[above] - sorted[below]) * (at - below)
}

/**
 * Terciles of the annual rainfall from RAIN_FIRST_YEAR to RAIN_LAST_YEAR; null
 * with no year. 40 years split 13, 14 and 13; the 41 from 1985 to 2025 split
 * 14 dry, 13 normal and 14 rainy.
 */
export function rainTerciles(series: TimeSeriesPoint[]): RainTerciles | null {
  const sorted = rainYearValues(series).sort((a, b) => a - b)
  if (sorted.length === 0) return null
  return { lowMm: quantile(sorted, 1 / 3), highMm: quantile(sorted, 2 / 3) }
}

/** Rainfall of RAIN_LAST_YEAR; null when that year has no data. */
export function rainLastYearMm(series: TimeSeriesPoint[]): number | null {
  const point = series.find((p) => rainYear(p) === RAIN_LAST_YEAR)
  return point && point.value !== null && Number.isFinite(point.value) ? point.value : null
}

// Charts of the story

/** Within this relative distance from the Caatinga, the territory reads as "perto". */
export const READING_NEAR_PCT = 10

/** Where a value stands against the Caatinga's; null without a reference. */
export function readingOf(here: number, reference: number | null): Reading | null {
  if (reference === null || !Number.isFinite(reference) || !Number.isFinite(here)) return null
  if (reference === 0) return here === 0 ? 'perto' : here > 0 ? 'acima' : 'abaixo'
  if ((Math.abs(here - reference) / Math.abs(reference)) * 100 < READING_NEAR_PCT) return 'perto'
  return here > reference ? 'acima' : 'abaixo'
}

/**
 * Where a value stands against a reference as both are printed: "perto" only
 * where they print the same ("0,6%" and "0,6%"), so a sentence never says
 * "igual à" beside two different figures; else above or below. Null without
 * a reference.
 */
export function printedReading(here: number, reference: number | null, format: (n: number) => string): Reading | null {
  if (reference === null || !Number.isFinite(reference) || !Number.isFinite(here)) return null
  if (format(here) === format(reference)) return 'perto'
  return here > reference ? 'acima' : 'abaixo'
}

/** Null when the inventory has no stock over the territory. */
export function stockChart(report: StockReport, territory: TerritoryPayload): StockChart | null {
  const here = stockDensity(report)
  if (here === null) return null
  return { density: { here, reference: territory.biome.stockDensityTcHa } }
}

/**
 * Whole numbers adding up to `total`: each value's floor, then one more for
 * the largest remainders until the total is reached, the earlier on a tie.
 */
function largestRemainder(values: number[], total: number): number[] {
  const out = values.map(Math.floor)
  let left = Math.round(total - out.reduce((sum, v) => sum + v, 0))
  const byRemainder = values
    .map((v, i) => ({ i, rest: v - out[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i)
  for (const { i } of byRemainder) {
    if (left <= 0) break
    out[i] += 1
    left -= 1
  }
  return out
}

/**
 * How the stock divides between the soil and the parts of the vegetation
 * (Figma 19591:12689, "Onde está o carbono?"): the pools of STOCK_POOLS in
 * their order, each read by its band, with whole shares that add up to 100.
 * A pool the report lacks is left out, not shown as 0, and the shares divide
 * by the pools listed. Empty when they hold no stock.
 */
export function stockComposition(report: StockReport): StockPart[] {
  const byBand = new Map(report.pools.map((p) => [p.band, p.tc]))
  const listed = STOCK_POOLS.flatMap((pool) => {
    const tc = byBand.get(pool.band)
    return typeof tc === 'number' && Number.isFinite(tc) ? [{ key: pool.key, label: pool.label, tonnes: Math.max(0, tc) }] : []
  })
  const total = listed.reduce((sum, p) => sum + p.tonnes, 0)
  if (!(total > 0)) return []

  const exact = listed.map((p) => (p.tonnes / total) * 100)
  const whole = largestRemainder(exact, 100)
  return listed.map((p, i) => ({ ...p, sharePct: whole[i], exactPct: exact[i] }))
}

/**
 * A part's share as the composition table prints it: the whole share
 * ("53%"), and for a positive part the rounding took to 0, its share with
 * one decimal ("0,4%") or "< 0,1%" below 0,1, so it never reads as nothing.
 */
export function compositionShareText({ sharePct, exactPct }: Pick<StockPart, 'sharePct' | 'exactPct'>): string {
  if (sharePct > 0 || !(exactPct > 0)) return `${numero(sharePct, 0)}%`
  return `${shareFigure(exactPct)}%`
}

/** Direction of the biome's signed flux per hectare. */
export function biomeFluxDirection(perHaMg: number): FluxMetrics['direction'] {
  if (perHaMg === 0) return 'neutral'
  return perHaMg < 0 ? 'removal' : 'emission'
}

/** Null when GFW maps no forest in the territory, or the answer carries no region area. */
export function fluxChart(data: FluxThemeData, territory: TerritoryPayload): FluxChart | null {
  const m = fluxMetrics(data)
  const share = forestSharePct(data)
  if (!m || share === null) return null

  const biomePerHa = territory.biome.fluxPerForestHaMg
  let perForestHa: FluxChart['perForestHa'] = null
  if (m.direction !== 'neutral') {
    if (biomePerHa === null) {
      perForestHa = { here: m.perForestHaMg, reference: null }
    } else if (biomeFluxDirection(biomePerHa) === m.direction) {
      perForestHa = { here: m.perForestHaMg, reference: Math.abs(biomePerHa) }
    }
  }

  return {
    forestShare: { here: share, reference: territory.biome.forestSharePct },
    perForestHa,
  }
}

/** Null when either year has no MapBiomas pixel over the territory. */
export function landUseChart(data: LandUseThemeData, territory: TerritoryPayload): LandUseChart | null {
  const firstYear = `${LAND_USE_FIRST_YEAR}` as const
  const lastYear = `${LAND_USE_LAST_YEAR}` as const
  const from = nativeSharePct(data.areas[firstYear])
  const to = nativeSharePct(data.areas[lastYear])
  if (from === null || to === null) return null

  const ref = territory.biome.nativeSharePct
  return {
    here:      { from, to },
    reference: ref ? { from: ref[firstYear], to: ref[lastYear] } : null,
    series:    { here: data.series, reference: territory.biome.nativeSeries },
  }
}

/** Null without a region area to divide by; a territory where nothing burned still has a chart. */
export function fireChart(data: FireThemeData, territory: TerritoryPayload): FireChart | null {
  const share = fireBurnedSharePct(data)
  const recurrence = fireRecurrenceSharesPct(data)
  const years = fireAnnualSharesPct(data)
  if (share === null || !recurrence || !years) return null
  const { biome } = territory
  return {
    burnedShare:      { here: share, reference: biome.fireBurnedSharePct },
    years,
    peakYear:         firePeakYear(data),
    referenceMeanPct: biome.fireAnnualMeanSharePct,
    recurrence:       { here: recurrence, reference: biome.fireRecurrenceSharesPct },
  }
}

/**
 * Whether any year of the fire period burned. Where none did, the Fogo tab
 * keeps its cards and its answer says so, in place of its chart and its table.
 */
export function hasBurned(chart: FireChart): chart is FireChart & { peakYear: number } {
  return chart.peakYear !== null
}

/** A year by the terciles of the territory's own years: the driest third, the middle one or the rainiest. */
export function rainKind(valueMm: number, terciles: RainTerciles): RainYearKind {
  if (valueMm < terciles.lowMm) return 'seco'
  if (valueMm > terciles.highMm) return 'chuvoso'
  return 'normal'
}

/** Every year from RAIN_FIRST_YEAR to RAIN_LAST_YEAR; null when none has data. */
export function rainChart(series: TimeSeriesPoint[], territory: TerritoryPayload): RainChartData | null {
  const meanMm = rainMeanMm(series)
  const terciles = rainTerciles(series)
  if (meanMm === null || terciles === null) return null

  const byYear = new Map<number, number>()
  for (const p of series) {
    if (p.value !== null && Number.isFinite(p.value)) byYear.set(rainYear(p), p.value)
  }

  const years: RainChartData['years'] = []
  for (let year = RAIN_FIRST_YEAR; year <= RAIN_LAST_YEAR; year++) {
    const valueMm = byYear.get(year) ?? null
    years.push({ year, valueMm, kind: valueMm === null ? null : rainKind(valueMm, terciles) })
  }

  return {
    years,
    meanMm,
    terciles,
    highlightYear: RAIN_LAST_YEAR,
    mean: { here: meanMm, reference: territory.biome.rainMeanMm },
  }
}

/** The values of the years with data, in year order. */
function measuredMm(data: RainChartData): number[] {
  return data.years.flatMap((y) => (y.valueMm === null ? [] : [y.valueMm]))
}

/**
 * A year's place among the years measured, counted from the end it is
 * nearer: from the driest when it is at or below their median, else from the
 * rainiest. Ties share the better place. Null for a year without data.
 */
export function rainRank(
  data: RainChartData,
  year: number,
): { position: number; total: number; end: 'seco' | 'chuvoso' } | null {
  const valueMm = data.years.find((y) => y.year === year)?.valueMm
  const values = measuredMm(data)
  if (valueMm === null || valueMm === undefined || values.length === 0) return null
  const median = quantile([...values].sort((a, b) => a - b), 0.5)
  const end = valueMm <= median ? 'seco' : 'chuvoso'
  const ahead = values.filter((v) => (end === 'seco' ? v < valueMm : v > valueMm)).length
  return { position: ahead + 1, total: values.length, end }
}

/** How many of the years measured fall in each class: 14, 13 and 14 of 41. */
export function rainCounts(data: RainChartData): Record<RainYearKind, number> {
  const counts: Record<RainYearKind, number> = { seco: 0, normal: 0, chuvoso: 0 }
  for (const y of data.years) if (y.valueMm !== null && y.kind) counts[y.kind] += 1
  return counts
}

/** The rainiest year, the earliest on a tie: the default year of the rain chart. */
export function rainiestYear(data: RainChartData): number {
  let best: { year: number; valueMm: number } | null = null
  for (const y of data.years) {
    if (y.valueMm !== null && (best === null || y.valueMm > best.valueMm)) best = { year: y.year, valueMm: y.valueMm }
  }
  return best?.year ?? data.highlightYear
}

/**
 * The first and last years with data: the period the mean covers, and the
 * bars run. A year missing at either end (2025 not yet in CHIRPS) narrows it.
 */
export function rainPeriod(data: RainChartData): { first: number; last: number } {
  const measured = data.years.filter((y) => y.valueMm !== null)
  if (measured.length === 0) return { first: RAIN_FIRST_YEAR, last: RAIN_LAST_YEAR }
  return { first: measured[0].year, last: measured[measured.length - 1].year }
}

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]

/**
 * End of a comparison bar's scale: a round number at least 10% past the larger
 * of the two values, so neither bar nor marker sits on the track's end. 1 when
 * there is nothing to draw.
 */
export function chartMax(...values: (number | null)[]): number {
  const top = Math.max(0, ...values.filter((v): v is number => v !== null && Number.isFinite(v)).map(Math.abs))
  if (!(top > 0)) return 1
  const target = top * 1.1
  const power = 10 ** Math.floor(Math.log10(target))
  return (NICE_STEPS.find((n) => n * power >= target - 1e-9 * power) ?? 10) * power
}
