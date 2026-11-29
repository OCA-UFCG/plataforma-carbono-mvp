import { describe, expect, it } from 'vitest'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ComparisonBar, { type ComparisonBarProps } from '@/components/territorios/charts/ComparisonBar'
import CompositionBar, { CompositionTable, type CompositionRow } from '@/components/territorios/charts/CompositionBar'
import LevelsBar, { type Level, type LevelsBarProps } from '@/components/territorios/charts/LevelsBar'
import RecurrenceTable, { type RecurrenceTableProps } from '@/components/territorios/charts/RecurrenceTable'
import RainClassBar, { rainClassPct } from '@/components/territorios/charts/RainClassBar'
import YearLineChart, { LineKey, linePath, valueIn, type YearLineChartProps } from '@/components/territorios/charts/YearLineChart'
import YearBarChart, { type YearBar, type YearBarChartProps } from '@/components/territorios/charts/YearBarChart'
import YearSummary, { SummaryEntry } from '@/components/territorios/charts/YearSummary'
import { useYearSelection, type YearSelectionOptions } from '@/components/territorios/charts/useYearSelection'
import ClassTag from '@/components/territorios/kpi/ClassTag'
import { FIRE_COLORS, LAND_USE_LINE_COLORS, RAIN_COLORS, STOCK_POOL_COLORS } from '@/config/territorios/palette'
import type { RainYearKind } from '@/types/territorios'

// Values of Campina Grande (PB) and of the whole Caatinga as the API returned
// them on 2026-09-27, fire on 2026-10-05 (municipios|campina-grande and
// bioma|bioma-caatinga).

const html = <P extends object>(component: ComponentType<P>, props: P) =>
  renderToStaticMarkup(createElement(component, props))

/** Every percentage the markup positions or sizes something with. */
function placedPercents(markup: string): number[] {
  return [...markup.matchAll(/(?:width|left|bottom|padding-left|padding-right|--at|--h):\s*(-?[\d.]+)%/g)].map((m) => Number(m[1]))
}

function expectSound(markup: string) {
  expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  expect(markup).not.toMatch(/width:\s*-/)
  for (const pct of placedPercents(markup)) {
    expect(pct).toBeGreaterThanOrEqual(0)
    expect(pct).toBeLessThanOrEqual(100)
  }
}

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

const FIRE_LEVELS: Level[] = [
  { key: 'never', name: 'Nunca queimou', color: FIRE_COLORS.never },
  { key: 'once', name: '1 vez', color: FIRE_COLORS.once },
  { key: 'twoToFour', name: '2 a 4 vezes', color: FIRE_COLORS.twoToFour },
  { key: 'fivePlus', name: '5 vezes ou mais', color: FIRE_COLORS.fivePlus },
]

const CG_REGION_HA = 59_298.68
const CG_RECURRENCE = {
  once: (1_455.74 / CG_REGION_HA) * 100,
  twoToFour: (357.68 / CG_REGION_HA) * 100,
  fivePlus: (49.75 / CG_REGION_HA) * 100,
  never: 100 - (1_863.17 / CG_REGION_HA) * 100,
}
const BIOME_RECURRENCE = { never: 87.96, once: 7.37, twoToFour: 4.11, fivePlus: 0.55 }

/** Campina Grande's rain, 1985 to 2025, as the API returned it on 2026-11-27. */
const CG_RAIN_MM = [
  1063.28, 879.7, 520.13, 805.66, 735.13, 433.02, 584.33, 539.36, 298.83, 682.63,
  595.42, 696.61, 549.23, 296.99, 477.98, 955.53, 621.54, 636.68, 570.0, 912.09,
  588.54, 509.11, 610.32, 765.58, 792.4, 687.48, 1081.6, 428.7, 561.46, 523.93,
  409.86, 485.75, 464.96, 585.16, 570.77, 751.34, 425.54, 793.47, 620.18, 675.78,
  447.03,
]

/** Paraíba's tree cover against the Caatinga's (Figma 19591:12828). */
const cover = (over: Partial<ComparisonBarProps> = {}): ComparisonBarProps => ({
  here: { name: 'Paraíba', value: 19.046 }, reference: { name: 'Caatinga', value: 26.778 }, max: 100,
  format: (n) => ({ value: nf0.format(n), unit: '%' }), color: '#1b6464',
  description: 'Paraíba: 19% da área com árvores. Caatinga: 27%.', ...over,
})

describe('ComparisonBar', () => {
  it('draws Paraíba\'s share as a fill and the Caatinga\'s as a marker, with the description as the figure caption', () => {
    const markup = html(ComparisonBar, cover())
    expect(markup).toMatch(/^<figure class="tg-chart tg-cmp"><figcaption class="tg-sr">Paraíba: 19% da área com árvores. Caatinga: 27%.<\/figcaption><div class="tg-graphic" aria-hidden="true">/)
    // The territory named over the bar, its figure in the fill's color; the Caatinga under it, in the ink.
    expect(markup).toContain('<p class="tg-cmp-label">Paraíba <b class="tg-cmp-figure" style="color:#1b6464">19</b>%</p>')
    expect(markup).toContain('<p class="tg-cmp-label">Caatinga <b class="tg-cmp-figure" style="color:#001d27">27</b>%</p>')
    expect(markup).toContain('class="tg-cmp-fill" style="width:19.05%;background:#1b6464"')
    expect(markup).toContain('class="tg-cmp-marker" style="--at:26.78%;background:#001d27"')
    // Each label centred on its value: in a box twice as wide as the value is from the start.
    expect(markup).toContain('<div class="tg-cmp-label-box" style="width:38.1%">')
    expect(markup).toContain('<div class="tg-cmp-label-box" style="width:53.56%">')
    expect(markup.indexOf('Paraíba')).toBeLessThan(markup.indexOf('tg-cmp-track'))
    expect(markup.indexOf('tg-cmp-track')).toBeLessThan(markup.lastIndexOf('Caatinga'))
    expectSound(markup)
  })

  it('leaves the marker and its label out without a reference', () => {
    const markup = html(ComparisonBar, cover({ reference: null, description: 'Paraíba: 19% da área com árvores.' }))
    expect(markup).not.toContain('Caatinga')
    expect(markup).not.toContain('tg-cmp-marker')
    expect(markup.match(/tg-cmp-label-box/g)).toHaveLength(1)
    expectSound(markup)
  })

  it('centres a label past the middle from the end, so a label near either end stays in the row', () => {
    const markup = html(ComparisonBar, cover({ here: { name: 'Paraíba', value: 98 }, reference: { name: 'Caatinga', value: 1 } }))
    expect(markup).toContain('<div class="tg-cmp-label-box" style="margin-left:96%;width:4%;flex-direction:row-reverse">')
    expect(markup).toContain('<div class="tg-cmp-label-box" style="width:2%">')
    expectSound(markup)
  })

  it('draws no fill for a territory at 0', () => {
    const markup = html(ComparisonBar, cover({ here: { name: 'Paraíba', value: 0 } }))
    expect(markup).not.toContain('tg-cmp-fill')
    expect(markup).toContain('<div class="tg-cmp-label-box" style="width:0%">')
    expectSound(markup)
  })

  it('stops a value past the maximum at the end of the bar and still prints it', () => {
    const markup = html(ComparisonBar, cover({ here: { name: 'Paraíba', value: 120 }, reference: { name: 'Caatinga', value: 0 } }))
    expect(markup).toContain('width:100%;background:#1b6464')
    expect(markup).toContain('>120</b>')
    expect(markup).toContain('--at:0%')
    expectSound(markup)
  })

  it('survives a scale without a maximum', () => {
    expectSound(html(ComparisonBar, cover({ max: 0 })))
  })
})

describe('LevelsBar', () => {
  const props: LevelsBarProps = {
    levels: FIRE_LEVELS,
    rows: [
      { label: 'Campina Grande', shares: CG_RECURRENCE },
      { label: 'Caatinga', shares: BIOME_RECURRENCE },
    ],
  }

  // Figma 19591:13358: a bar a row, named on its left, the classes in order
  // inside a 1 px outline; the table under it carries the shares.
  it('draws a bar a row, named on its left, its classes in order and as wide as their shares', () => {
    const markup = html(LevelsBar, props)
    expect(markup).toMatch(/^<div class="tg-levels tg-graphic" aria-hidden="true">/)
    expect([...markup.matchAll(/<span class="tg-levels-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(['Campina Grande', 'Caatinga'])
    const fills = [...markup.matchAll(/class="tg-levels-seg" style="background:(#[0-9a-f]{6});flex-grow:([\d.]+)"/g)].map((m) => [m[1], Number(m[2])])
    expect(fills.map(([color]) => color)).toEqual([...FIRE_LEVELS.map((l) => l.color), ...FIRE_LEVELS.map((l) => l.color)])
    expect(fills[4]).toEqual([FIRE_COLORS.never, 87.96])
    expect(fills[7]).toEqual([FIRE_COLORS.fivePlus, 0.55])
    // Only the table says the shares.
    expect(markup).not.toContain('%<')
    expectSound(markup)
  })

  it('draws no segment for a class without area, and an empty bar for a row without shares', () => {
    const markup = html(LevelsBar, {
      ...props,
      rows: [{ label: 'Aqui', shares: { never: 100, once: 0, twoToFour: 0, fivePlus: 0 } }, { label: 'Caatinga', shares: {} }],
    })
    expect(markup.match(/class="tg-levels-seg"/g)).toHaveLength(1)
    expect(markup.match(/class="tg-levels-bar"/g)).toHaveLength(2)
    expectSound(markup)
  })
})

// Paraíba's pools as the API returned them on 2026-11-28 (Figma 19591:12689).
const PB_COMPOSITION: CompositionRow[] = [
  { key: 'solo', label: 'Carbono orgânico do solo', color: STOCK_POOL_COLORS.solo, pct: 52.85, share: '53%', tonnes: '124 milhões' },
  { key: 'aerea', label: 'Biomassa aérea', color: STOCK_POOL_COLORS.aerea, pct: 25.74, share: '26%', tonnes: '60,6 milhões' },
  { key: 'subterranea', label: 'Biomassa subterrânea', color: STOCK_POOL_COLORS.subterranea, pct: 14.04, share: '14%', tonnes: '33,0 milhões' },
  { key: 'serrapilheira', label: 'Serrapilheira', color: STOCK_POOL_COLORS.serrapilheira, pct: 3.84, share: '4%', tonnes: '9,0 milhões' },
  { key: 'madeiraMorta', label: 'Madeira morta', color: STOCK_POOL_COLORS.madeiraMorta, pct: 3.54, share: '3%', tonnes: '8,3 milhões' },
]

describe('CompositionBar', () => {
  // Figma 19591:12689: one bar 22 high inside a 1 px outline, a segment per
  // pool in the table's order, as wide as its share; the table carries the figures.
  it('draws a segment per pool, in order and as wide as its share, hidden from a screen reader', () => {
    const markup = html(CompositionBar, { rows: PB_COMPOSITION })
    expect(markup).toMatch(/^<div class="tg-composition-bar tg-graphic" aria-hidden="true">/)
    const segments = [...markup.matchAll(/class="tg-composition-seg" style="background:(#[0-9a-f]{6});flex-grow:([\d.]+)"/g)].map((m) => [m[1], Number(m[2])])
    expect(segments).toEqual(PB_COMPOSITION.map((row) => [row.color, row.pct]))
    expect(markup).not.toContain('%<')
    expectSound(markup)
  })

  it('draws no segment for a pool without stock', () => {
    const markup = html(CompositionBar, { rows: [PB_COMPOSITION[0], { ...PB_COMPOSITION[1], pct: 0 }] })
    expect(markup.match(/class="tg-composition-seg"/g)).toHaveLength(1)
  })
})

describe('CompositionTable', () => {
  const cells = (markup: string) => [...markup.matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => m[1].replace(/<[^>]+>/g, '|').split('|').filter(Boolean))

  it('lists each pool with its swatch, its share of the stock and its tonnes (Figma 19591:12689)', () => {
    const markup = html(CompositionTable, { rows: PB_COMPOSITION, labelledBy: 'onde-esta' })
    expect(markup).toMatch(/^<table class="territorios-tabela territorios-tabela--composicao" aria-labelledby="onde-esta">/)
    expect(cells(markup)).toEqual([
      ['Do estoque', 'Toneladas'],
      ['Carbono orgânico do solo', '53%', '124 milhões'],
      ['Biomassa aérea', '26%', '60,6 milhões'],
      ['Biomassa subterrânea', '14%', '33,0 milhões'],
      ['Serrapilheira', '4%', '9,0 milhões'],
      ['Madeira morta', '3%', '8,3 milhões'],
    ])
    expect(markup).toContain('<thead><tr><td></td><th scope="col">Do estoque</th><th scope="col">Toneladas</th></tr></thead>')
    expect(markup).toContain(`<th scope="row"><span class="territorios-tabela-amostra" style="background:${STOCK_POOL_COLORS.solo}"></span>Carbono orgânico do solo</th>`)
  })
})

describe('RecurrenceTable', () => {
  const rows = (reference: boolean): RecurrenceTableProps['rows'] => FIRE_LEVELS.map((l) => ({
    label:     l.name,
    color:     l.color,
    here:      CG_RECURRENCE[l.key as keyof typeof CG_RECURRENCE],
    reference: reference ? BIOME_RECURRENCE[l.key as keyof typeof BIOME_RECURRENCE] : null,
  }))
  const cells = (markup: string) => [...markup.matchAll(/<tr>(.*?)<\/tr>/g)].map((m) => m[1].replace(/<[^>]+>/g, '|').split('|').filter(Boolean))

  it('lists each class with its swatch, the territory\'s share and the Caatinga\'s (Figma 19591:13358)', () => {
    const markup = html(RecurrenceTable, { rows: rows(true), hereLabel: 'Campina Grande', labelledBy: 'fogo-vezes' })
    expect(markup).toMatch(/^<table class="territorios-tabela" aria-labelledby="fogo-vezes">/)
    expect(cells(markup)).toEqual([
      ['Campina Grande', 'Caatinga'],
      ['Nunca queimou', '97%', '88%'],
      ['1 vez', '2,5%', '7,4%'],
      ['2 a 4 vezes', '0,6%', '4,1%'],
      ['5 vezes ou mais', '&lt; 0,1%', '0,6%'],
    ])
    // The corner is a plain cell, so no header is left without a name.
    expect(markup).toContain('<thead><tr><td></td><th scope="col">Campina Grande</th><th scope="col">Caatinga</th></tr></thead>')
    expect(markup).toContain(`<th scope="row"><span class="territorios-tabela-amostra" style="background:${FIRE_COLORS.never}"></span>Nunca queimou</th>`)
    expect(markup.match(/<th scope="row">/g)).toHaveLength(4)
  })

  it('leaves the Caatinga\'s column out when no row has its share', () => {
    const markup = html(RecurrenceTable, { rows: rows(false), hereLabel: 'Caatinga' })
    expect(cells(markup)[0]).toEqual(['Caatinga'])
    expect(cells(markup)[1]).toEqual(['Nunca queimou', '97%'])
    expect(markup).not.toContain('aria-labelledby')
  })
})

describe('YearLineChart', () => {
  // Native vegetation of Campina Grande and of the Caatinga, 1985-2025, as the
  // API returned it on 2026-11-22 (Figma 19591:13217).
  const yearly = (values: (number | null)[]) => values.map((value, i) => ({ year: 1985 + i, value }))
  const CG = [
    34.04, 34.32, 34.33, 32.65, 29.44, 28.42, 28.03, 27.08, 26.43, 26.47, 26.03, 25.1, 24.54, 24.26, 24.36, 25.8,
    28.71, 29.54, 30.36, 31.26, 31.84, 32.19, 32.34, 32.27, 31.38, 32.07, 32.54, 32.62, 32.51, 32.74, 32.94, 33.24,
    33.42, 33.46, 33.22, 33.03, 32.62, 31.87, 32.08, 31.81, 32.25,
  ]
  const BIOME = [
    74.06, 74.07, 73.89, 73.4, 72.8, 72.17, 71.64, 71.12, 70.62, 70.11, 69.79, 69.57, 69.45, 69.12, 69.14, 69.06,
    68.81, 68.63, 68.39, 68.09, 68.01, 67.93, 67.84, 67.66, 67.52, 67.35, 67.12, 66.72, 66.44, 66.32, 66.13, 66.08,
    66.06, 66.03, 65.92, 65.74, 65.38, 64.75, 63.97, 63.39, 62.6,
  ]
  const props = (over: Partial<YearLineChartProps> = {}): YearLineChartProps => ({
    lines: [
      { label: 'Campina Grande', color: LAND_USE_LINE_COLORS.here, points: yearly(CG) },
      { label: 'Caatinga', color: LAND_USE_LINE_COLORS.biome, points: yearly(BIOME), dashed: true },
    ],
    selected:    2025,
    onSelect:    () => {},
    onLeave:     () => {},
    instruction: 'Use as setas para mudar de ano.',
    yearLabel:   (year) => `${year}: rótulo`,
    ...over,
  })

  it('draws 41 years of Campina Grande against the dashed Caatinga on a fixed 0-100% axis (Figma 19591:13217)', () => {
    const markup = html(YearLineChart, props())
    expect(markup).toContain('d="M0 65.96 L2.5 65.68 L5 65.67')
    expect(markup).toMatch(/L100 67\.75" stroke="#27725b"/)
    expect(markup).toMatch(/L100 37\.4" stroke="#526f78"/)
    expect(markup.match(/tg-ylines-path--dashed/g)).toHaveLength(1)
    expect([...markup.matchAll(/<span style="bottom:[\d.]+%">([^<]+)<\/span>/g)].map((m) => m[1]))
      .toEqual(['0%', '25%', '50%', '75%', '100%'])
    // Every fifth year under its point, the first and the last on the plot's edges.
    expect([...markup.matchAll(/<span style="left:([\d.]+)%">(\d{4})<\/span>/g)].map((m) => [Number(m[1]), m[2]]))
      .toEqual([[0, '1985'], [12.5, '1990'], [25, '1995'], [37.5, '2000'], [50, '2005'], [62.5, '2010'], [75, '2015'], [87.5, '2020'], [100, '2025']])
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('makes each year an image the keys and the pointer select, only the selected one in the Tab order', () => {
    const markup = html(YearLineChart, props({ labelledBy: 'uso-anos', selected: 2000 }))
    expect(markup.match(/role="img"/g)).toHaveLength(41)
    expect(markup).toContain('aria-label="1985: rótulo"')
    expect(markup.match(/tabindex="0"/g)).toHaveLength(1)
    expect(markup.match(/tabindex="-1"/g)).toHaveLength(40)
    expect(markup).toMatch(/aria-label="2000: rótulo" tabindex="0"/)
    const group = /<div role="group" aria-labelledby="uso-anos" aria-describedby="([^"]+)"/.exec(markup)
    expect(group).not.toBeNull()
    expect(markup).toContain(`id="${group![1]}" class="tg-sr">Use as setas para mudar de ano.</p>`)
  })

  it('marks the selected year with a rule and a dot on each line at its value', () => {
    const markup = html(YearLineChart, props())
    expect(markup.match(/tg-yline--selected/g)).toHaveLength(1)
    expect(markup.match(/class="tg-yline-rule"/g)).toHaveLength(1)
    expect(markup).toMatch(/class="tg-yline tg-yline--selected"[^>]*aria-label="2025: /)
    expect(markup).toContain('<span class="tg-yline-dot" style="bottom:32.25%;background:#27725b"></span>')
    expect(markup).toContain('<span class="tg-yline-dot tg-yline-dot--dashed" style="bottom:62.6%;background:#526f78"></span>')
  })

  it('leaves the dot out of a line without a value that year, and breaks the line there', () => {
    const gap = [...CG]
    const values: (number | null)[] = gap
    values[40] = null
    const markup = html(YearLineChart, props({ lines: [{ label: 'Campina Grande', color: LAND_USE_LINE_COLORS.here, points: yearly(values) }] }))
    expect(markup).toContain('class="tg-yline-rule"')
    expect(markup).not.toContain('tg-yline-dot')
    expect(linePath([
      { year: 2000, value: 40 }, { year: 2001, value: null }, { year: 2002, value: 120 }, { year: 2003, value: -5 },
    ], 2000, 3)).toBe('M0 60 M66.67 0 L100 100')
  })

  it('draws the biome alone as one line with one dot', () => {
    const markup = html(YearLineChart, props({ lines: [{ label: 'Caatinga', color: LAND_USE_LINE_COLORS.here, points: yearly(BIOME) }] }))
    expect(markup.match(/class="tg-ylines-path[^"]*"/g)).toHaveLength(1)
    expect(markup.match(/class="tg-yline-dot[^"]*"/g)).toHaveLength(1)
  })

  it('gives the first year the Tab when the selected one is not drawn', () => {
    const markup = html(YearLineChart, props({ selected: 1900 }))
    expect(markup.match(/tabindex="0"/g)).toHaveLength(1)
    expect(markup).toMatch(/aria-label="1985: rótulo" tabindex="0"/)
    expect(markup).not.toContain('tg-yline--selected')
  })

  // The years the map's comparator draws (Figma 19591:13217): a dashed rule
  // at each, an open circle on the territory's line and the year over the plot.
  const markLabels = (markup: string) =>
    [...markup.matchAll(/<span class="tg-ylines-mark-label( tg-ylines-mark-label--before)?" style="left:([^"]+)">(\d{4})<\/span>/g)]
      .map((m) => [m[3], m[2], m[1] ? 'before' : 'after'])

  it('marks the map\'s two years with a dashed rule, an open circle on the territory line and the year over the plot', () => {
    const markup = html(YearLineChart, props({ marks: [1985, 2025] }))
    expect(markup.match(/class="tg-ylines-mark"/g)).toHaveLength(2)
    expect(markup).toContain('<span class="tg-ylines-mark" style="left:0%"><span class="tg-ylines-mark-dot" style="bottom:34.04%;border-color:#27725b"></span></span>')
    expect(markup).toContain('<span class="tg-ylines-mark" style="left:100%"><span class="tg-ylines-mark-dot" style="bottom:32.25%;border-color:#27725b"></span></span>')
    // The earlier year's label ends at its rule and the later one's starts at
    // it, each kept on the plot: 1985 starts at the left edge, 2025 ends at the right one.
    expect(markLabels(markup)).toEqual([
      ['1985', 'max(0px, min(0% - 28px, 100% - 60px))', 'before'],
      ['2025', 'min(100% - 28px, max(100%, 0% + 4px, 32px))', 'after'],
    ])
    // Under the selected year's rule and dots, which follow them in the markup.
    expect(markup.indexOf('tg-ylines-mark')).toBeLessThan(markup.indexOf('tg-yline-rule'))
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('places the marks in order whichever side holds the earlier year', () => {
    const markup = html(YearLineChart, props({ marks: [2010, 1990] }))
    expect(markLabels(markup)).toEqual([
      ['1990', 'max(0px, min(12.5% - 28px, 100% - 60px))', 'before'],
      ['2010', 'min(100% - 28px, max(62.5%, 12.5% + 4px, 32px))', 'after'],
    ])
  })

  it('draws one mark for two equal years, none for a year off the chart, and none without marks', () => {
    expect(html(YearLineChart, props({ marks: [2000, 2000] })).match(/class="tg-ylines-mark"/g)).toHaveLength(1)
    expect(html(YearLineChart, props({ marks: [1900, 2000] })).match(/class="tg-ylines-mark"/g)).toHaveLength(1)
    expect(html(YearLineChart, props())).not.toContain('tg-ylines-mark')
    expect(html(YearLineChart, props({ marks: [] }))).not.toContain('tg-ylines-mark')
  })

  it('keeps the rule but leaves the circle out where the territory line has no value', () => {
    const values: (number | null)[] = [...CG]
    values[0] = null
    const markup = html(YearLineChart, props({
      marks: [1985, 2025],
      lines: [{ label: 'Campina Grande', color: LAND_USE_LINE_COLORS.here, points: yearly(values) }],
    }))
    expect(markup.match(/class="tg-ylines-mark"/g)).toHaveLength(2)
    expect(markup.match(/class="tg-ylines-mark-dot"/g)).toHaveLength(1)
  })

  it('draws a line\'s key as thick as the line: 3 px solid, 2 px for the dashed one', () => {
    expect(html(LineKey, { color: '#27725b' })).toBe('<span class="tg-line-key" style="background:#27725b" aria-hidden="true"></span>')
    expect(html(LineKey, { color: '#526f78', dashed: true }))
      .toBe('<span class="tg-line-key tg-line-key--thin" style="background:#526f78" aria-hidden="true"></span>')
  })

  it('reads a line\'s value in a year, and null for a year without one or off the line', () => {
    const line = { label: 'Campina Grande', color: LAND_USE_LINE_COLORS.here, points: [
      { year: 2000, value: 40 }, { year: 2001, value: null }, { year: 2002, value: Number.NaN },
    ] }
    expect(valueIn(line, 2000)).toBe(40)
    expect(valueIn(line, 2001)).toBeNull()
    expect(valueIn(line, 2002)).toBeNull()
    expect(valueIn(line, 1999)).toBeNull()
  })
})

describe('YearBarChart', () => {
  // Campina Grande, 1985-2025, as the API returned it on 2026-11-27 (Figma 19591:13013).
  const kindOf = (mm: number): RainYearKind => (mm < 542.6 ? 'seco' : mm > 680.3 ? 'chuvoso' : 'normal')
  const bars = (values: (number | null)[]): YearBar[] => values.map((mm, i) => ({
    year:      1985 + i,
    value:     mm,
    color:     mm === null ? RAIN_COLORS.normal : RAIN_COLORS[kindOf(mm)],
    ariaLabel: mm === null ? `${1985 + i}: sem dado` : `${1985 + i}: ${nf0.format(mm)} mm, ${kindOf(mm)}`,
  }))
  const props = (over: Partial<YearBarChartProps> = {}): YearBarChartProps => ({
    bars:        bars(CG_RAIN_MM),
    selected:    2011,
    onSelect:    () => {},
    onLeave:     () => {},
    ticks:       [0, 250, 500, 750, 1000, 1250],
    formatTick:  (n) => nf0.format(n),
    mean:        625.2,
    instruction: 'Use as setas para mudar de ano.',
    ...over,
  })

  it('draws one bar per year of Campina Grande, each read as its year, value and class', () => {
    const markup = html(YearBarChart, props())
    expect(markup.match(/role="img"/g)).toHaveLength(41)
    expect(markup).toContain('aria-label="2011: 1.082 mm, chuvoso"')
    expect(markup).toContain('aria-label="1985: 1.063 mm, chuvoso"')
    expect(markup).toContain('aria-label="2025: 447 mm, seco"')
    // 1.081,6 mm on a 1.250 axis.
    expect(markup).toContain('--h:86.53%')
    expectSound(markup)
  })

  it('describes its keys on a group, and lets only the selected year take the Tab', () => {
    const markup = html(YearBarChart, props())
    const group = /<div role="group" aria-describedby="([^"]+)"/.exec(markup)
    expect(group).not.toBeNull()
    expect(markup).toContain(`id="${group![1]}" class="tg-sr">Use as setas para mudar de ano.</p>`)
    expect(markup.match(/tabindex="0"/g)).toHaveLength(1)
    expect(markup.match(/tabindex="-1"/g)).toHaveLength(40)
    expect(markup).toMatch(/aria-label="2011: 1.082 mm, chuvoso" tabindex="0"/)
  })

  it('names the group by the heading it is given, and by nothing when given none', () => {
    expect(html(YearBarChart, props({ labelledBy: 'chuva-anos' }))).toMatch(/<div role="group" aria-labelledby="chuva-anos" aria-describedby="/)
    expect(html(YearBarChart, props())).not.toContain('aria-labelledby')
  })

  it('outlines the selected year with a pointer over it', () => {
    const markup = html(YearBarChart, props())
    expect(markup.match(/tg-ybar--selected/g)).toHaveLength(1)
    expect(markup.match(/class="tg-ybar-pointer"/g)).toHaveLength(1)
    expect(markup).toMatch(/class="tg-ybar tg-ybar--selected"[^>]*aria-label="2011: /)
  })

  it('names every tick of the axis and every fifth year', () => {
    const markup = html(YearBarChart, props())
    expect([...markup.matchAll(/<span style="bottom:[\d.]+%">([\d.]+)<\/span>/g)].map((m) => m[1]))
      .toEqual(['0', '250', '500', '750', '1.000', '1.250'])
    expect([...markup.matchAll(/<span style="left:[\d.]+%">(\d{4})<\/span>/g)].map((m) => m[1]))
      .toEqual(['1985', '1990', '1995', '2000', '2005', '2010', '2015', '2020', '2025'])
    // Each year under the middle of its bar: 1985 is the first of 41.
    expect(markup).toContain('<span style="left:1.22%">1985</span>')
  })

  it('draws the mean as a dashed line at its height, and none without one', () => {
    expect(html(YearBarChart, props())).toContain('<span class="tg-ybars-mean" style="bottom:50.02%"></span>')
    expect(html(YearBarChart, props({ mean: undefined }))).not.toContain('tg-ybars-mean')
  })

  it('outlines a bar too light for the surface, and leaves the darker ones plain', () => {
    const markup = html(YearBarChart, props())
    expect(markup).toContain(`background:${RAIN_COLORS.normal};box-shadow:inset 0 0 0 1px`)
    expect(markup).toContain(`style="background:${RAIN_COLORS.chuvoso}"`)
  })

  it('keeps a year without data in its place, said as "sem dado", with nothing to draw', () => {
    const values: (number | null)[] = [...CG_RAIN_MM]
    values[5] = null
    const markup = html(YearBarChart, props({ bars: bars(values) }))
    expect(markup.match(/role="img"/g)).toHaveLength(41)
    expect(markup).toContain('aria-label="1990: sem dado"')
    expect(markup.match(/tg-ybar--empty/g)).toHaveLength(1)
    expectSound(markup)
  })

  it('gives the first year the Tab when the selected one is not drawn', () => {
    const markup = html(YearBarChart, props({ selected: 1900 }))
    expect(markup.match(/tabindex="0"/g)).toHaveLength(1)
    expect(markup).toMatch(/aria-label="1985: [^"]*" tabindex="0"/)
    expect(markup).not.toContain('tg-ybar--selected')
  })

  // A click selects the year without moving the focus to it, so a mouse user
  // never ends in the keyboard's state, where leaving keeps the year: the
  // pointer leaving always gives back the default (handoff 19591:17345).
  it('keeps the focus where it was when the mouse presses a year', () => {
    let handlers: ReturnType<typeof useYearSelection>['groupHandlers'] | null = null
    function Probe(options: YearSelectionOptions) {
      handlers = useYearSelection(options).groupHandlers
      return null
    }
    html(Probe, { years: [1985, 1986], selected: 1985, onSelect: () => {}, onLeave: () => {} })
    let prevented = false
    handlers!.onMouseDown({ preventDefault: () => { prevented = true } } as never)
    expect(prevented).toBe(true)
  })
})

describe('YearSummary', () => {
  it('reads the selected year, its class, its value and how far it is from the mean (Figma 19591:12116)', () => {
    const markup = html(YearSummary, {
      year: 1985, tag: createElement(ClassTag, { kind: 'chuvoso', label: 'Chuvoso' }), value: '1.618 mm',
      text: '106% acima da média histórica da Paraíba', note: 'Ano mais chuvoso', color: '#1f5a6b',
    })
    const shown = markup.replace(/<[^>]+>/g, '|').split('|').filter(Boolean)
    expect(shown).toEqual(['1985', 'Chuvoso', '1.618 mm', '106% acima da média histórica da Paraíba', 'Ano mais chuvoso'])
    expect(markup).toContain('style="color:#1f5a6b"')
  })

  it('sets several regions side by side, each value with its name and its line\'s key (Figma 19591:12316)', () => {
    const markup = html(YearSummary, {
      year: 2025,
      note: 'No mapa',
      children: [
        createElement(SummaryEntry, { key: 'pb', value: '57%', name: 'Paraíba' }, createElement(LineKey, { color: '#27725b' })),
        createElement(SummaryEntry, { key: 'bioma', value: '63%', name: 'Caatinga' }, createElement(LineKey, { color: '#526f78', dashed: true })),
      ],
    })
    expect(markup.replace(/<[^>]+>/g, '|').split('|').filter(Boolean)).toEqual(['2025', '57%', 'Paraíba', '63%', 'Caatinga', 'No mapa'])
    expect(markup.match(/class="tg-summary-entry"/g)).toHaveLength(2)
    expect(markup).not.toContain('tg-summary-text">')
  })

  it('leaves out the note, the tag and an empty text', () => {
    const markup = html(YearSummary, { year: 1990, value: 'sem dado', text: '' })
    expect(markup.replace(/<[^>]+>/g, '|').split('|').filter(Boolean)).toEqual(['1990', 'sem dado'])
    expect(markup).not.toContain('tg-summary-note')
  })
})

describe('RainClassBar', () => {
  const props = (marker: { valueMm: number; label: string } | null) => ({
    lowMm: 661.9, highMm: 869.3, minMm: 347, maxMm: 1_618.4,
    bands: {
      seco:    { name: 'Seco', range: 'abaixo de 662 mm' },
      normal:  { name: 'Normal', range: '662 a 869 mm' },
      chuvoso: { name: 'Chuvoso', range: 'acima de 869 mm' },
    },
    marker,
    description: '2025: seco, 606 mm.',
  })

  it('draws three equal bands and the year under the dry one (Figma 19591:12116)', () => {
    const markup = html(RainClassBar, props({ valueMm: 606, label: 'Paraíba: 606 mm' }))
    const shown = markup.replace(/<[^>]+>/g, '|').split('|').filter(Boolean)
    expect(shown).toEqual([
      '2025: seco, 606 mm.', 'Seco', 'abaixo de 662 mm', 'Normal', '662 a 869 mm', 'Chuvoso', 'acima de 869 mm', 'Paraíba: 606 mm',
    ])
    for (const kind of ['seco', 'normal', 'chuvoso'] as const) expect(markup).toContain(`background:${RAIN_COLORS[kind]}`)
    expect(markup).toContain('--at:27.42%')
    expectSound(markup)
  })

  it('draws the bands without a pointer when the year has no data', () => {
    const markup = html(RainClassBar, props(null))
    expect(markup).not.toContain('tg-class-pointer')
    expect(markup).toContain('acima de 869 mm')
    expectSound(markup)
  })
})

describe('rainClassPct', () => {
  // Bands of 735 and 899 mm around an 817 mm mean, years from 500 to 1.200 mm.
  const at = (mm: number) => rainClassPct(mm, 735, 899, 500, 1_200)

  it('puts each class in its own third, the limits on the band edges', () => {
    expect(at(817)).toBe(50)
    expect(at(735)).toBeCloseTo(100 / 3, 1)
    expect(at(899)).toBeCloseTo(200 / 3, 1)
    expect(at(600)).toBeGreaterThan(0)
    expect(at(600)).toBeLessThan(100 / 3)
    expect(at(1_000)).toBeGreaterThan(200 / 3)
  })

  it('keeps the driest and rainiest years on the ends, and a value past them too', () => {
    expect(at(500)).toBe(0)
    expect(at(1_200)).toBe(100)
    expect(rainClassPct(400, 735, 899, 500, 1_200)).toBe(0)
  })
})
