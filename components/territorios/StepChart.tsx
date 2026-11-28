// The charts of each theme step, each under its question: the chart inputs of
// storyValues.ts with the labels of CHART_SCRIPT. On the biome itself there is
// nothing to compare with, so the single row is the Caatinga.

import { useId, type ReactNode } from 'react'
import ComparisonBar from './charts/ComparisonBar'
import CompositionBar, { CompositionTable, type CompositionRow } from './charts/CompositionBar'
import LevelsBar, { type Level } from './charts/LevelsBar'
import RainClassBar from './charts/RainClassBar'
import RecurrenceTable from './charts/RecurrenceTable'
import YearBarChart, { type YearBar } from './charts/YearBarChart'
import YearLineChart, { LineKey, valueIn, type YearLine } from './charts/YearLineChart'
import YearSummary, { SummaryEntry } from './charts/YearSummary'
import { formatShare, outlineOf } from './charts/ChartFigure'
import { usePickedYear } from './charts/usePickedYear'
import ClassTag from './kpi/ClassTag'
import {
  CLASS_TAG_COLORS,
  FIRE_COLORS,
  FIRE_YEAR_COLOR,
  FLUX_COLORS,
  LAND_USE_LINE_COLORS,
  RAIN_COLORS,
  STEP_COLORS,
  STOCK_POOL_COLORS,
} from '@/config/territorios/palette'
import { LAND_USE_LAST_YEAR, type TerritoryType } from '@/config/territorios/story'
import { CHART_SCRIPT, RAIN_KIND_LABELS } from '@/config/territorios/storyScript'
import { numero } from '@/lib/mapa/format'
import { niceTicks, tickDecimals } from '@/lib/territorios/chartScale'
import { COMPARATOR_YEARS } from '@/lib/territorios/comparator'
import {
  chartMax,
  compositionShareText,
  fireChart,
  fluxChart,
  fluxMetrics,
  formatNumber,
  formatPercent,
  hasBurned,
  landUseChart,
  rainChart,
  rainComparison,
  rainCounts,
  rainPeriod,
  rainiestYear,
  printedReading,
  stockChart,
  stockComposition,
  tonnesFigure,
} from '@/lib/territorios/storyValues'
import { measuredInsideBiome, territoryNames, type TerritoryNames } from '@/lib/territorios/territoryNames'
import type {
  Comparison,
  FireChart,
  LandUseChart,
  NativeShareYear,
  RainChartData,
  RainYearKind,
  StockPart,
  TerritoryPayload,
  ThemeData,
  ThemeId,
  ThemeResponse,
} from '@/types/territorios'

export interface StepChartProps {
  theme:     ThemeId
  response:  ThemeResponse
  territory: TerritoryPayload
  type:      TerritoryType
  /** Heading level of each chart's question: 4 in a tab, 5 in the summary. */
  titleLevel?: 4 | 5
  /**
   * The years the map draws on the land use tab, its comparator's left and
   * right, in that order; 1985 and 2025 by default.
   */
  mapYears?:   readonly [number, number]
}

function dataOf<K extends ThemeId>(response: ThemeResponse, theme: K): Extract<ThemeData, { theme: K }> | null {
  if (response.status !== 'available' || response.data?.theme !== theme) return null
  return response.data as Extract<ThemeData, { theme: K }>
}

function Bar({ value, label, format, color, max, alone }: {
  value:   Comparison
  /** Title above the bar, and the start of its accessible description. */
  label:   string
  format:  (n: number) => string
  color:   string
  max?:    number
  /** The biome itself: no marker, and the bar is the Caatinga's. */
  alone:   boolean
}) {
  const reference = alone ? null : value.reference
  return (
    <ComparisonBar
      here={value.here}
      reference={reference}
      max={max ?? chartMax(value.here, reference)}
      format={format}
      color={color}
      label={label}
      hereLabel={alone ? CHART_SCRIPT.biome : CHART_SCRIPT.here}
      description={CHART_SCRIPT.compare(label, format(value.here), reference === null ? null : format(reference))}
    />
  )
}

/**
 * A chart of the redesigned tabs under its question and the line that says
 * how to read it (Figma 19591:12116, "Como esse ano é classificado?"). The
 * Estoque tab sets its pair of cards under one too (StepContent).
 */
export function Section({ title, text, level, className, headingId, children }: {
  title:      string
  text:       string
  level:      4 | 5
  className?: string
  /** For a chart that names itself by its question. */
  headingId?: string
  children:   ReactNode
}) {
  const Heading = level === 4 ? 'h4' : 'h5'
  return (
    <div className={className ? `tg-section ${className}` : 'tg-section'}>
      <div className="tg-section-head">
        <Heading id={headingId} className="tg-section-title">{title}</Heading>
        <p className="tg-section-text">{text}</p>
      </div>
      {children}
    </div>
  )
}

const RAIN_KINDS: RainYearKind[] = ['seco', 'normal', 'chuvoso']

/** The bands the years are classed on, and the last year's place among them. */
function RainClasses({ data, counts, names, level }: {
  data:   RainChartData
  /** rainCounts(data). */
  counts: Record<RainYearKind, number>
  names:  TerritoryNames
  level:  4 | 5
}) {
  const t = CHART_SCRIPT.chuva
  const values = data.years.flatMap((y) => (y.valueMm === null ? [] : [y.valueMm]))
  const year = data.years.find((y) => y.year === data.highlightYear)
  const known = year && year.valueMm !== null && year.kind ? { ...year, valueMm: year.valueMm, kind: year.kind } : null
  const { lowMm: low, highMm: high } = data.terciles
  const [lowText, highText] = [formatNumber(low), formatNumber(high)]

  return (
    <Section
      level={level}
      title={CHART_SCRIPT.titles.chuvaClass}
      text={t.classText(names.of, counts.seco, counts.normal, counts.chuvoso)}
      className="tg-section--class"
    >
      <RainClassBar
        lowMm={low}
        highMm={high}
        minMm={Math.min(...values)}
        maxMm={Math.max(...values)}
        bands={{
          seco:    { name: RAIN_KIND_LABELS.seco, range: t.bands.seco(lowText) },
          normal:  { name: RAIN_KIND_LABELS.normal, range: t.bands.normal(lowText, highText) },
          chuvoso: { name: RAIN_KIND_LABELS.chuvoso, range: t.bands.chuvoso(highText) },
        }}
        marker={known && { valueMm: known.valueMm, label: t.marker(names.name, formatNumber(known.valueMm)) }}
        description={t.classDescription(
          known && { year: known.year, kind: RAIN_KIND_LABELS[known.kind].toLowerCase(), mm: formatNumber(known.valueMm) },
          lowText,
          highText,
        )}
      />
    </Section>
  )
}

/**
 * The year-by-year chart, the selected year's summary over it and the legend
 * under it. The selection is this step's own state, kept with the territory
 * it was made on: a year picked on one territory never shows on the next,
 * which opens on its rainiest year.
 */
function RainYears({ data, counts, territoryKey, names, inBiome, level }: {
  data:         RainChartData
  /** rainCounts(data). */
  counts:       Record<RainYearKind, number>
  territoryKey: string
  names:        TerritoryNames
  inBiome:      boolean
  level:        4 | 5
}) {
  const t = CHART_SCRIPT.chuva
  const headingId = useId()
  const { first, last } = rainPeriod(data)
  const years = data.years.filter((y) => y.year >= first && y.year <= last)
  const fallback = rainiestYear(data)
  const { selected, pick, reset } = usePickedYear(territoryKey, years.map((y) => y.year), fallback)
  const point = years.find((y) => y.year === selected)

  const bars: YearBar[] = years.map((y) => ({
    year:      y.year,
    value:     y.valueMm,
    color:     RAIN_COLORS[y.kind ?? 'normal'],
    ariaLabel: y.valueMm === null || !y.kind
      ? t.noBar(y.year)
      : t.bar(y.year, formatNumber(y.valueMm), RAIN_KIND_LABELS[y.kind].toLowerCase()),
  }))
  const maxMm = Math.max(0, ...years.map((y) => y.valueMm ?? 0))

  let summary = { value: t.noValue, text: '', kind: null as RainYearKind | null }
  if (point && point.valueMm !== null && point.kind) {
    const { direction, pct } = rainComparison(point.valueMm, data.meanMm)
    summary = { value: `${formatNumber(point.valueMm)} mm`, text: t.fromMean(formatPercent(pct), direction, names.of), kind: point.kind }
  }

  return (
    <Section level={level} title={CHART_SCRIPT.titles.chuvaYears} text={t.yearsText(first, last)} headingId={headingId}>
      <YearSummary
        year={selected}
        tag={summary.kind && <ClassTag kind={summary.kind} label={RAIN_KIND_LABELS[summary.kind]} />}
        value={summary.value}
        text={summary.text}
        note={selected === fallback ? t.peak : undefined}
        color={summary.kind ? CLASS_TAG_COLORS[summary.kind].text : undefined}
      />
      <YearBarChart
        bars={bars}
        selected={selected}
        onSelect={pick}
        onLeave={reset}
        ticks={niceTicks(maxMm)}
        formatTick={formatNumber}
        mean={data.meanMm}
        instruction={t.instruction}
        labelledBy={headingId}
      />
      <ul className="tg-legend tg-ybars-legend">
        <li>
          <span className="tg-ybars-legend-mean" />
          <span><b>{t.meanLegend(names.of, inBiome)}</b>{` ${formatNumber(data.meanMm)} mm`}</span>
        </li>
        {RAIN_KINDS.map((kind) => (
          <li key={kind}>
            <span className="tg-swatch" style={{ background: RAIN_COLORS[kind], boxShadow: outlineOf(RAIN_COLORS[kind]) }} />
            <span><b>{t.kindCount(counts[kind])}</b>{` ${t.kindVerb(kind, counts[kind])}`}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

/** The years the map draws before the visitor picks others. */
const LAND_USE_MAP_YEARS: readonly [number, number] = [COMPARATOR_YEARS.left, COMPARATOR_YEARS.right]

/** A region's line on the land use chart and its change from the first year to the last. */
interface LandUseRegion {
  line:   YearLine
  change: { from: number; to: number } | null
}

const toPoints = (series: NativeShareYear[]) => series.map((p) => ({ year: p.year, value: p.sharePct }))

/**
 * The native vegetation year by year (Figma 19591:12316, 19591:13217): the
 * selected year's summary over the chart and the legend of the two changes
 * under it. As the rain's, the selection is kept with the territory it was
 * made on. The chart marks the two years the map's comparator draws, and the
 * summary says "No mapa" on either; it opens on the right one, 2025 until the
 * visitor picks another, and goes back to it when the pointer or the focus
 * leaves (Figma 19591:17345: "Os números do cartão e da pílula atualizam ao
 * trocar o ano"). The cards above stay on 2025. The biome has one line, its own.
 */
function LandUseYears({ chart, here, territoryKey, names, alone, level, mapYears }: {
  chart:        LandUseChart
  /** chart.series.here, with a value in at least one year. */
  here:         NativeShareYear[]
  territoryKey: string
  names:        TerritoryNames
  alone:        boolean
  level:        4 | 5
  /** Left and right, in that order. */
  mapYears:     readonly [number, number]
}) {
  const t = CHART_SCRIPT.uso
  const headingId = useId()

  const regions: LandUseRegion[] = [
    { line: { label: names.name, color: LAND_USE_LINE_COLORS.here, points: toPoints(here) }, change: chart.here },
  ]
  if (!alone && chart.series.reference) {
    regions.push({
      line:   { label: CHART_SCRIPT.biome, color: LAND_USE_LINE_COLORS.biome, dashed: true, points: toPoints(chart.series.reference) },
      change: chart.reference,
    })
  }
  const lines = regions.map((r) => r.line)
  const years = here.map((p) => p.year)
  const right = mapYears[1]
  const fallback = years.includes(right) ? right
    : years.includes(LAND_USE_LAST_YEAR) ? LAND_USE_LAST_YEAR : years[years.length - 1]
  const { selected, pick, reset } = usePickedYear(territoryKey, years, fallback)
  const printed = (value: number | null) => (value === null ? t.noValue : formatShare(value))
  const spoken = (value: number | null) => (value === null ? t.noValue : formatPercent(value))

  return (
    <Section level={level} title={CHART_SCRIPT.titles.uso} text={t.yearsText(names.of, years[0], years[years.length - 1])} headingId={headingId}>
      <YearSummary year={selected} note={mapYears.includes(selected) ? t.onMap : undefined}>
        {lines.map((line) => (
          <SummaryEntry key={line.label} value={printed(valueIn(line, selected))} name={line.label}>
            <LineKey color={line.color} dashed={line.dashed} />
          </SummaryEntry>
        ))}
      </YearSummary>
      <YearLineChart
        lines={lines}
        selected={selected}
        onSelect={pick}
        onLeave={reset}
        instruction={t.instruction}
        labelledBy={headingId}
        yearLabel={(year) => t.year(year, lines.map((line) => t.value(line.label, spoken(valueIn(line, year)))))}
        marks={mapYears}
      />
      <ul className="tg-legend tg-ylines-legend">
        {regions.map(({ line, change }) => (
          <li key={line.label}>
            <LineKey color={line.color} dashed={line.dashed} />
            {change
              ? <span><b>{t.legendName(line.label)}</b>{` ${t.legendChange(formatShare(change.from), formatShare(change.to))}`}</span>
              : <span><b>{line.label}</b></span>}
          </li>
        ))}
      </ul>
    </Section>
  )
}

const FIRE_LEVELS: Level[] = (['never', 'once', 'twoToFour', 'fivePlus'] as const).map((key) => ({
  key, name: CHART_SCRIPT.fogo.levels[key], color: FIRE_COLORS[key],
}))

/**
 * The burned share year by year (Figma 19591:12454, 19591:13358): the
 * selected year's summary over the bars and the legend under them. As the
 * rain's, the selection is kept with the territory it was made on; it opens
 * on the year with most fire and goes back to it when the pointer or the
 * focus leaves. The dashed line is the Caatinga's yearly mean, the biome's
 * own on the biome, so the axis reaches it too; without it the chart has no
 * line and the summary nothing to compare with.
 */
function FireYears({ chart, peakYear, territoryKey, names, level }: {
  chart:        FireChart
  /** chart.peakYear, a year that burned. */
  peakYear:     number
  territoryKey: string
  names:        TerritoryNames
  level:        4 | 5
}) {
  const t = CHART_SCRIPT.fogo
  const headingId = useId()
  const { selected, pick, reset } = usePickedYear(territoryKey, chart.years.map((y) => y.year), peakYear)
  const mean = chart.referenceMeanPct
  const point = chart.years.find((y) => y.year === selected)

  const bars: YearBar[] = chart.years.map((y) => ({
    year:      y.year,
    value:     y.sharePct,
    color:     FIRE_YEAR_COLOR,
    ariaLabel: t.bar(y.year, formatShare(y.sharePct)),
  }))
  const ticks = niceTicks(Math.max(0, mean ?? 0, ...chart.years.map((y) => y.sharePct)))
  const digits = tickDecimals(ticks)

  return (
    <Section level={level} title={t.yearsTitle(names.of)} text={t.yearsText} headingId={headingId}>
      <YearSummary
        year={selected}
        value={point ? formatShare(point.sharePct) : t.noValue}
        text={point ? t.summary(printedReading(point.sharePct, mean, formatShare)) : ''}
        note={selected === peakYear ? t.peak : undefined}
      />
      <YearBarChart
        bars={bars}
        selected={selected}
        onSelect={pick}
        onLeave={reset}
        ticks={ticks}
        formatTick={(n) => `${numero(n, digits)}%`}
        mean={mean ?? undefined}
        instruction={t.instruction}
        labelledBy={headingId}
      />
      <ul className="tg-legend tg-ybars-legend">
        <li>
          <span className="tg-swatch" style={{ background: FIRE_YEAR_COLOR }} />
          <span>{t.yearLegend}</span>
        </li>
        {mean !== null && (
          <li>
            <span className="tg-ybars-legend-mean" />
            <span><b>{t.meanLegend}</b>{` ${formatShare(mean)}`}</span>
          </li>
        )}
      </ul>
    </Section>
  )
}

/**
 * How many years the fire reached the area (Figma 19591:12454): a bar for
 * the territory over the Caatinga's, each named on its left, then the table
 * of every share, named by the section's question. The biome has one of each.
 */
function FireRecurrence({ chart, names, alone, level }: {
  chart: FireChart
  names: TerritoryNames
  alone: boolean
  level: 4 | 5
}) {
  const t = CHART_SCRIPT.fogo
  const headingId = useId()
  const { here } = chart.recurrence
  const reference = alone ? null : chart.recurrence.reference
  const bars = [{ label: names.name, shares: { ...here } }]
  if (reference) bars.push({ label: CHART_SCRIPT.biome, shares: { ...reference } })

  return (
    <Section level={level} title={t.levelsTitle(names.the)} text={t.levelsText} headingId={headingId}>
      <LevelsBar levels={FIRE_LEVELS} rows={bars} />
      <RecurrenceTable
        hereLabel={names.name}
        labelledBy={headingId}
        rows={FIRE_LEVELS.map((l) => {
          const key = l.key as keyof typeof here
          return { label: l.name, color: l.color, here: here[key], reference: reference ? reference[key] : null }
        })}
      />
    </Section>
  )
}

/**
 * Where the carbon is (Figma 19591:12689, 19591:13583): the bar of the pools
 * in the table's order, then the table, named by the section's question.
 */
function StockComposition({ parts, level }: { parts: StockPart[]; level: 4 | 5 }) {
  const t = CHART_SCRIPT.estoque
  const headingId = useId()
  const rows: CompositionRow[] = parts.map((part) => ({
    key:    part.key,
    label:  part.label,
    color:  STOCK_POOL_COLORS[part.key],
    pct:    part.exactPct,
    share:  compositionShareText(part),
    tonnes: tonnesFigure(part.tonnes),
  }))
  return (
    <Section level={level} title={t.compositionTitle} text={t.compositionText} headingId={headingId}>
      <CompositionBar rows={rows} />
      <CompositionTable rows={rows} labelledBy={headingId} />
    </Section>
  )
}

export default function StepChart({
  theme, response, territory, type, titleLevel = 4, mapYears = LAND_USE_MAP_YEARS,
}: StepChartProps) {
  const alone = type.id === 'bioma'
  const bar = { alone }

  switch (theme) {
    // Figma 19591:12689 and 19591:13583: where the carbon is, under the
    // tab's cards (StepContent). Without stock, or without a pool of the
    // table, the cards stand alone.
    case 'estoque': {
      const data = dataOf(response, 'estoque')
      const parts = data && stockChart(data.report, territory) ? stockComposition(data.report) : []
      if (!parts.length) return null
      return <StockComposition parts={parts} level={titleLevel} />
    }

    case 'fluxo': {
      const data = dataOf(response, 'fluxo')
      const chart = data && fluxChart(data, territory)
      const m = data && fluxMetrics(data)
      if (!chart || !m) return null
      const perHa = chart.perForestHa && (
        <Bar
          {...bar}
          value={chart.perForestHa}
          label={CHART_SCRIPT.fluxoPerHa}
          format={formatNumber}
          color={m.direction === 'emission' ? FLUX_COLORS.emission : FLUX_COLORS.removal}
        />
      )
      return (
        <div className="territorios-graficos">
          <Bar {...bar} value={chart.forestShare} label={CHART_SCRIPT.fluxoShare} format={formatPercent} color={STEP_COLORS.fluxo} max={100} />
          {perHa}
        </div>
      )
    }

    // Figma 19591:12316 and 19591:13217: the chart under the tab's cards
    // (StepContent). Without a year of the series the cards stand alone.
    case 'uso': {
      const data = dataOf(response, 'uso')
      const chart = data && landUseChart(data, territory)
      if (!chart || !chart.series.here?.some((p) => p.sharePct !== null)) return null
      return (
        <LandUseYears
          chart={chart}
          here={chart.series.here}
          territoryKey={`${territory.recorteId}|${territory.featureId}`}
          names={territoryNames(territory, type)}
          alone={alone}
          level={titleLevel}
          mapYears={mapYears}
        />
      )
    }

    // Figma 19591:12454 and 19591:13358: the years, then the recurrence,
    // under the tab's cards (StepContent). Where nothing burned (hasBurned),
    // the answer says so in place of both.
    case 'fogo': {
      const data = dataOf(response, 'fogo')
      const chart = data && fireChart(data, territory)
      if (!chart || !hasBurned(chart)) return null
      const names = territoryNames(territory, type)
      return (
        <>
          <FireYears
            chart={chart}
            peakYear={chart.peakYear}
            territoryKey={`${territory.recorteId}|${territory.featureId}`}
            names={names}
            level={titleLevel}
          />
          <FireRecurrence chart={chart} names={names} alone={alone} level={titleLevel} />
        </>
      )
    }

    // Figma 19591:12116 and 19591:13013: the classes, then the years; both
    // sit in the tab's column of cards (StepContent), 12 apart.
    case 'chuva': {
      const data = dataOf(response, 'chuva')
      const chart = data && rainChart(data.series, territory)
      if (!chart) return null
      const names = territoryNames(territory, type)
      const counts = rainCounts(chart)
      return (
        <>
          <RainClasses data={chart} counts={counts} names={names} level={titleLevel} />
          <RainYears
            data={chart}
            counts={counts}
            territoryKey={`${territory.recorteId}|${territory.featureId}`}
            names={names}
            inBiome={measuredInsideBiome(territory, type)}
            level={titleLevel}
          />
        </>
      )
    }
  }
}
