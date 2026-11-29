// Text of each screen of the Territórios story: picks the variant a theme
// response calls for and fills the templates of the script it is given
// (storyScript() in config/territorios/storyScript.ts) with the numbers of
// storyValues.ts.
//
// A question naming `{territorio}` names the feature through territoryNames(),
// which drops the "PA " of settlements and their capitals. The biome variants
// drop the comparisons with the biome, which would compare the Caatinga with
// itself. The Território tab has no answer: its cards read the payload
// (components/territorios/StepContent.tsx), with the tiles of
// territoryIndicators() below. The Chuva, Uso da terra, Fogo and Estoque
// tabs' figures are their cards, from rainCards(), landUseCards(),
// fireCards() and stockCards(); their answers only say what is missing.

import { LAND_USE_LAST_YEAR, RAIN_LAST_YEAR, clippedToBiome, type TerritoryType } from '@/config/territorios/story'
import { CHART_SCRIPT, FEMININE_TYPES, TERRITORY_SCRIPT, type StoryScript } from '@/config/territorios/storyScript'
import {
  measuredInsideBiome,
  scopeOfPhrase,
  scopePhrase,
  territoryLocative,
  territoryNames,
} from '@/lib/territorios/territoryNames'
import {
  biomeAreaSharePct,
  fireChart,
  fluxMetrics,
  forestSharePct,
  formatNumber,
  formatPercent,
  hasBurned,
  landUseChart,
  rainChart,
  rainComparison,
  rainLastYearMm,
  rainPeriod,
  rainRank,
  readingOf,
  shareFigure,
  stockChart,
  tonnesParts,
} from '@/lib/territorios/storyValues'
import type {
  Indicator,
  RainYearKind,
  Reading,
  StepAnswer,
  TerritoryPayload,
  ThemeData,
  ThemeId,
  ThemeResponse,
} from '@/types/territorios'

function isBioma(type: TerritoryType): boolean {
  return type.id === 'bioma'
}

function availableData<K extends ThemeId>(
  response: ThemeResponse | undefined,
  theme: K,
): Extract<ThemeData, { theme: K }> | null {
  if (response?.status !== 'available' || response.data?.theme !== theme) return null
  return response.data as Extract<ThemeData, { theme: K }>
}

export interface StepInput {
  territory: TerritoryPayload
  type:      TerritoryType
  /** The theme's answer; undefined while it loads. */
  response?: ThemeResponse
  /** The story's words, as storyScript() builds them from the copy. */
  script:    StoryScript
}

type Answer = Omit<StepAnswer, 'question'>

function joinSentences(...parts: (string | null | false)[]): string {
  return parts.filter(Boolean).join(' ')
}

/** The reading against the Caatinga; null for the biome itself and without a reference. */
function against(here: number, reference: number | null, type: TerritoryType): { reading: Reading; reference: number } | null {
  if (isBioma(type) || reference === null) return null
  const reading = readingOf(here, reference)
  return reading ? { reading, reference } : null
}

/** Below this share of the biome the card would only say "menos de 0,1%". */
const SHARE_CARD_MIN_PCT = 0.1

/**
 * The tiles under the Território tab's cards (Figma 19591:12020): its share
 * of the biome, from 0,1% up, and its rank by area among the territories of
 * its type. None for the biome, which is the whole. A municipality enters
 * whole, past the biome edge, so its area is no share of the biome; it and
 * every type that falls under 0,1% keep the rank alone.
 */
export function territoryIndicators(
  { territory, type, script }: { territory: TerritoryPayload; type: TerritoryType; script: StoryScript },
): Indicator[] {
  if (isBioma(type)) return []
  const s = script.territory
  const share = clippedToBiome(type) ? biomeAreaSharePct(territory) : 0
  const items: Indicator[] = share >= SHARE_CARD_MIN_PCT
    ? [{ value: formatPercent(share), text: s.biomeShare(territoryLocative(territory, type)) }]
    : []
  const rank = territory.areaRank
  if (rank && type.plural) {
    const feminine = FEMININE_TYPES.has(type.id)
    items.push({
      value: TERRITORY_SCRIPT.rankValue(rank.position, feminine),
      text:  type.id === 'estado' ? s.stateRankText(rank.total) : s.rankText(rank.total, type.plural, feminine),
    })
  }
  return items
}

/**
 * The Estoque tab answers with its cards (stockCards); the sentence only says
 * when the inventory has no stock here, in place of the cards and the
 * composition: "sem dado", never zero, since where it has no pixel nothing
 * was measured.
 */
function stockAnswer({ response, territory, script }: StepInput): Answer {
  const data = availableData(response, 'estoque')
  const chart = data && stockChart(data.report, territory)
  return { headline: null, sentence: chart ? '' : script.answers.estoque.noData }
}

function fluxAnswer({ response, territory, type, script }: StepInput): Answer {
  const s = script.answers.fluxo
  const data = availableData(response, 'fluxo')
  const m = data && fluxMetrics(data)
  if (!data || !m) return { headline: null, sentence: s.noForest }

  const tonnes = tonnesParts(m.magnitudeMg)
  // Without the share, a reader credits the whole territory with the total.
  const share = forestSharePct(data)
  const cmp = share === null ? null : against(share, territory.biome.forestSharePct, type)
  return {
    headline: m.direction === 'neutral' ? null : { value: tonnes.value, unit: s.unit(tonnes.unit) },
    sentence: joinSentences(
      m.direction === 'removal' ? s.removal : m.direction === 'emission' ? s.emission : s.balance,
      share !== null && (cmp
        ? s.share(formatPercent(share), cmp.reading, formatPercent(cmp.reference))
        : s.shareOnly(formatPercent(share))),
    ),
  }
}

/**
 * The Uso da terra tab answers with its cards (landUseCards); the sentence
 * only says when MapBiomas has nothing for either year.
 */
function landUseAnswer({ response, territory, script }: StepInput): Answer {
  const data = availableData(response, 'uso')
  const chart = data && landUseChart(data, territory)
  return { headline: null, sentence: chart ? '' : script.answers.uso.noData }
}

/**
 * A card of a tab's pair, the territory's beside the Caatinga's: an
 * uppercase label, its figure and unit, and a caption.
 */
export interface PairCard {
  key:     'here' | 'biome'
  label:   string
  value:   string
  unit:    string
  caption: string
}

/**
 * The territory's card, and the Caatinga's beside it where the biome has the
 * figure; never on the biome itself, which would compare the Caatinga with
 * itself.
 */
function cardPair(type: TerritoryType, here: Omit<PairCard, 'key'>, biome: Omit<PairCard, 'key'> | null): PairCard[] {
  const cards: PairCard[] = [{ key: 'here', ...here }]
  if (biome && !isBioma(type)) cards.push({ key: 'biome', ...biome })
  return cards
}

/**
 * The cards of the Uso da terra tab (Figma 19591:12316, 19591:13217): the
 * territory's native vegetation in the last year, and the Caatinga's beside
 * it, not on the biome itself nor without the biome's share. They stand
 * without the yearly series, which only the chart needs. Null without both
 * years, while the theme loads and after it failed.
 */
export function landUseCards({ response, territory, type }: StepInput): PairCard[] | null {
  const data = availableData(response, 'uso')
  const chart = data && landUseChart(data, territory)
  if (!chart) return null

  const t = CHART_SCRIPT.uso
  const year = LAND_USE_LAST_YEAR
  const names = territoryNames(territory, type)
  return cardPair(
    type,
    { label: t.cardLabel(names.name, year), value: shareFigure(chart.here.to), unit: '%', caption: t.cardCaption(names.of) },
    chart.reference && { label: t.cardLabel(CHART_SCRIPT.biome, year), value: shareFigure(chart.reference.to), unit: '%', caption: t.biomeCaption },
  )
}

/** The total of the Estoque tab: an uppercase label, its figure, the scale word as its unit, and a caption. */
export interface StockTotalCard {
  label:   string
  value:   string
  /** "mil", "milhões"; none below a thousand tonnes. */
  unit?:   string
  caption: string
}

/** The cards of the Estoque tab (Figma 19591:12689, 19591:13583). */
export interface StockCards {
  total:   StockTotalCard
  /** The stock per hectare, the territory's beside the Caatinga's (cardPair). */
  density: PairCard[]
}

/**
 * The total as the stock tab's card: the scale word is the unit beside the
 * number ("2,7" "milhões"), and the tonnes read in words under it ("de
 * toneladas de carbono", "toneladas de carbono" after "mil").
 */
function stockTotal(totalTc: number, label: string, s: StoryScript['answers']['estoque']): StockTotalCard {
  const { value, unit } = tonnesParts(totalTc)
  const scaled = /^(mil|milhão|milhões|bilhão|bilhões)( de)? t$/.exec(unit)
  if (scaled) return { label, value, unit: scaled[1], caption: s.unit(`${scaled[2] ? 'de ' : ''}toneladas`) }
  const singular = value === '1' || value === 'menos de 1'
  return { label, value, caption: s.unit(singular ? 'tonelada' : 'toneladas') }
}

/**
 * The cards of the Estoque tab: the territory's total, then its stock per
 * hectare and the Caatinga's beside it, not on the biome itself nor without
 * the biome's figure. Null without stock (a report with no inventory pixel),
 * while the theme loads and after it failed.
 */
export function stockCards({ response, territory, type, script }: StepInput): StockCards | null {
  const data = availableData(response, 'estoque')
  const chart = data && stockChart(data.report, territory)
  if (!data || !chart) return null

  const t = CHART_SCRIPT.estoque
  const names = territoryNames(territory, type)
  const { here, reference } = chart.density
  const perHa = (value: number) => ({ value: formatNumber(value), unit: t.densityUnit, caption: t.densityCaption })
  return {
    total:   stockTotal(data.report.totalTc, t.totalLabel(names.of), script.answers.estoque),
    density: cardPair(
      type,
      { label: names.title, ...perHa(here) },
      reference === null ? null : { label: CHART_SCRIPT.biome, ...perHa(reference) },
    ),
  }
}

/**
 * The tick on the map's stock ramp at the territory's stock per hectare, as
 * the mean of where it was measured ("da parte analisada", "do município");
 * null without stock.
 */
export function stockLegendMarker({ response, territory, type }: StepInput): { value: number; label: string } | null {
  const data = availableData(response, 'estoque')
  const chart = data && stockChart(data.report, territory)
  if (!chart) return null
  const { here } = chart.density
  return { value: here, label: CHART_SCRIPT.estoque.mapMarker(formatNumber(here), scopeOfPhrase(territory, type)) }
}

/**
 * The Fogo tab answers with its cards (fireCards); the sentence only says
 * when MapBiomas Fogo has nothing here, or that nothing burned (hasBurned),
 * under the cards and in place of the chart and the table.
 */
function fireAnswer({ response, territory, script }: StepInput): Answer {
  const s = script.answers.fogo
  const data = availableData(response, 'fogo')
  const chart = data && fireChart(data, territory)
  if (!chart) return { headline: null, sentence: s.noData }
  return { headline: null, sentence: hasBurned(chart) ? '' : s.none }
}

/**
 * The cards of the Fogo tab (Figma 19591:12454, 19591:13358): the share of
 * the territory that burned at least once from 1985 to 2023, 0% where
 * nothing did, and the Caatinga's beside it, not on the biome itself nor
 * without the biome's share. Null without data, while the theme loads and
 * after it failed.
 */
export function fireCards({ response, territory, type, script }: StepInput): PairCard[] | null {
  const data = availableData(response, 'fogo')
  const chart = data && fireChart(data, territory)
  if (!chart) return null

  const { here, reference } = chart.burnedShare
  return cardPair(
    type,
    { label: territoryNames(territory, type).name, value: shareFigure(here), unit: '%', caption: script.answers.fogo.unit },
    reference === null ? null : { label: CHART_SCRIPT.biome, value: shareFigure(reference), unit: '%', caption: CHART_SCRIPT.fogo.biomeCaption },
  )
}

/**
 * The Chuva tab answers with its cards (rainCards); the sentence only says
 * what is missing: the whole series, or the last year, whose cards then give
 * way to it.
 */
function rainAnswer({ response, territory, script }: StepInput): Answer {
  const s = script.answers.chuva
  const data = availableData(response, 'chuva')
  const chart = data && rainChart(data.series, territory)
  if (!data || !chart) return { headline: null, sentence: s.noData }
  return { headline: null, sentence: rainLastYearMm(data.series) === null ? s.missing : '' }
}

/** A card of the Chuva tab: an uppercase label, its figure and a caption. */
export interface RainStat {
  key:     'mean' | 'biome' | 'rank'
  label:   string
  value:   string
  unit?:   string
  caption: string
}

/** The cards of the Chuva tab (Figma 19591:12116, 19591:13013). */
export interface RainCards {
  /** The last year's own card, with its class; null when that year has no data. */
  year:  { label: string; kind: RainYearKind; tag: string; value: string; unit: string; caption: string } | null
  /**
   * The three cards under it: the territory's mean, the Caatinga's (not on
   * the biome itself, nor without the biome's mean) and the year's rank (not
   * without the year).
   */
  stats: RainStat[]
}

/** Null without a rain series, while the theme loads and after it failed. */
export function rainCards({ response, territory, type }: StepInput): RainCards | null {
  const data = availableData(response, 'chuva')
  const chart = data && rainChart(data.series, territory)
  if (!chart) return null

  const t = CHART_SCRIPT.chuva
  const names = territoryNames(territory, type)
  const { first, last } = rainPeriod(chart)
  const point = chart.years.find((y) => y.year === chart.highlightYear)

  let year: RainCards['year'] = null
  if (point && point.valueMm !== null && point.kind) {
    const { direction, pct } = rainComparison(point.valueMm, chart.meanMm)
    year = {
      label:   t.yearLabel(names.name, point.year),
      kind:    point.kind,
      tag:     t.yearTag[point.kind],
      value:   formatNumber(point.valueMm),
      unit:    'mm',
      caption: t.yearCaption(point.year, t.fromMean(formatPercent(pct), direction, names.of)),
    }
  }

  const stats: RainStat[] = [{
    key:     'mean',
    label:   t.meanLabel,
    value:   formatNumber(chart.meanMm),
    unit:    'mm',
    caption: t.meanCaption(names.of, measuredInsideBiome(territory, type), first, last),
  }]
  const cmp = against(chart.meanMm, chart.mean.reference, type)
  if (cmp) {
    stats.push({ key: 'biome', label: t.biomeLabel, value: formatNumber(cmp.reference), unit: 'mm', caption: t.biomeCaption[cmp.reading] })
  }
  const rank = year && rainRank(chart, chart.highlightYear)
  if (rank) {
    stats.push({
      key:     'rank',
      label:   t.rankLabel(chart.highlightYear),
      value:   TERRITORY_SCRIPT.rankValue(rank.position, false),
      caption: t.rankCaption(rank.end, rank.total),
    })
  }
  return { year, stats }
}

/**
 * The tick on the map's rain ramp at the last year's rain, and where it was
 * measured ("na parte analisada", "no município"); null without that year.
 */
export function rainLegendMarker({ response, territory, type }: StepInput): { value: number; label: string } | null {
  const data = availableData(response, 'chuva')
  const mm = data ? rainLastYearMm(data.series) : null
  if (mm === null) return null
  return { value: mm, label: CHART_SCRIPT.chuva.mapMarker(formatNumber(mm), RAIN_LAST_YEAR, scopePhrase(territory, type)) }
}

/** A theme answer the text can read: settled, and of the theme asked. */
function settled(theme: ThemeId, response: ThemeResponse | undefined): response is ThemeResponse {
  return response !== undefined && response.status !== 'unavailable' && response.theme === theme
}

/**
 * The question, the big figure and the one sentence of a theme's tab. A theme
 * still loading or failed gets the question alone; the screen shows its own state.
 */
export function stepAnswer(step: ThemeId, input: StepInput): StepAnswer {
  const question = input.script.question(step, territoryNames(input.territory, input.type))
  if (!settled(step, input.response)) return { question, headline: null, sentence: '' }

  switch (step) {
    case 'estoque':    return { question, ...stockAnswer(input) }
    case 'fluxo':      return { question, ...fluxAnswer(input) }
    case 'uso':        return { question, ...landUseAnswer(input) }
    case 'fogo':       return { question, ...fireAnswer(input) }
    case 'chuva':      return { question, ...rainAnswer(input) }
  }
}
