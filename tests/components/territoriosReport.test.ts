import { describe, expect, it } from 'vitest'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import MapLegend from '@/components/territorios/MapLegend'
import PanelNav, { TabNav } from '@/components/territorios/PanelNav'
import ReportActions, { type ReportActionsProps } from '@/components/territorios/ReportActions'
import ReportBand from '@/components/territorios/ReportBand'
import ReportTabs from '@/components/territorios/ReportTabs'
import ReportTop from '@/components/territorios/ReportTop'
import { StoryScriptProvider } from '@/components/territorios/StoryScriptContext'
import StepIcon from '@/components/territorios/StepIcon'
import TerritoryChooser from '@/components/territorios/TerritoryChooser'
import TypeCards from '@/components/territorios/TypeCards'
import YearComparator, { type YearComparatorProps } from '@/components/territorios/YearComparator'
import ThemeStep from '@/components/territorios/ThemeStep'
import { TERRITORY_TYPES, type TerritoryType } from '@/config/territorios/story'
import { copyFromEntry } from '@/lib/content/site/model'
import { TERRITORIOS_COPY, territoriosCopyDefaults, type TerritoriosCopy } from '@/lib/content/territorios'
import { territoryLegend, themeLegend } from '@/lib/territorios/mapStyle'
import type { BiomeReference, TerritoryPayload, TerritoryTypeId, ThemeData, ThemeResponse } from '@/types/territorios'

// The panels read the story's words from the provider the page puts above
// them; without a copy of its own, a test renders the shipped one.
const html = <P extends object>(component: ComponentType<P>, props: P, copy: TerritoriosCopy = territoriosCopyDefaults()) =>
  renderToStaticMarkup(createElement(StoryScriptProvider, { copy }, createElement(component, props)))

const noop = () => {}
const typeOf = (id: TerritoryTypeId): TerritoryType => TERRITORY_TYPES.find((t) => t.id === id)!

/** Every <button> of a markup: its text without tags, and whether it is disabled. */
function buttons(markup: string): { text: string; disabled: boolean }[] {
  return [...markup.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, attrs, inner]) => ({
    text: inner.replace(/<[^>]+>/g, '').trim(),
    disabled: /\sdisabled=""/.test(attrs),
  }))
}

describe('ReportTabs', () => {
  it('opens on "Localização" while a territory is chosen, every step disabled', () => {
    const markup = html(ReportTabs, { current: 'localizacao', stepsEnabled: false, onLocation: null, onSelect: noop })
    expect(buttons(markup)).toEqual([
      { text: 'Localização', disabled: false },
      { text: 'Território', disabled: true },
      { text: 'Chuva', disabled: true },
      { text: 'Uso da terra', disabled: true },
      { text: 'Fogo', disabled: true },
      { text: 'Estoque', disabled: true },
      { text: 'Fluxo', disabled: true },
    ])
    expect(markup).toMatch(/aria-current="step"[^>]*>Localização</)
    expect(markup).toContain('<nav class="territorios-abas territorios-no-print" aria-label="Etapas do recorte">')
  })

  it('marks the open step and leads back to the chooser', () => {
    const markup = html(ReportTabs, { current: 'fogo', stepsEnabled: true, onLocation: noop, onSelect: noop })
    expect(buttons(markup).every((b) => !b.disabled)).toBe(true)
    expect(markup).toMatch(/aria-current="step"[^>]*>Fogo</)
    expect(markup.match(/aria-current/g)).toHaveLength(1)
  })

  it('disables "Localização" for the bioma, which has nothing to choose', () => {
    const markup = html(ReportTabs, { current: 'territorio', stepsEnabled: true, onLocation: null, onSelect: noop })
    expect(buttons(markup)[0]).toEqual({ text: 'Localização', disabled: true })
  })
})

const ACTIONS: ReportActionsProps = {
  type: typeOf('municipio'), onChangeType: noop, location: null, shareTitle: null, download: null,
}

/** What "Baixar" offers on an open report; its menu is tested in territoriosSheets.test.ts. */
const DOWNLOAD: ReportActionsProps['download'] = { key: 'municipios|juazeiro', tab: 'territorio', onChoose: noop }

/** The buttons of a markup but the "Baixar" menu's items, which stay in the page while it is closed. */
const actionButtons = (markup: string) => buttons(markup.replace(/<div[^>]*role="menu".*?<\/div>/, ''))

describe('ReportActions', () => {
  it('asks for a location and disables both buttons before a territory is chosen', () => {
    const markup = html(ReportActions, ACTIONS)
    expect(markup).toContain('<p class="territorios-selo">Localização: escolher</p>')
    expect(actionButtons(markup)).toEqual([
      { text: 'Recorte: município. Trocar tipo', disabled: false },
      { text: 'Baixar', disabled: true },
      { text: 'Compartilhar', disabled: true },
    ])
    expect(markup).toContain('/images/territorios/icones/compartilhar-desabilitado.svg')
  })

  it('names the chosen territory and opens the chooser from its badge', () => {
    const markup = html(ReportActions, {
      ...ACTIONS, location: { value: 'Juazeiro (BA)', onEdit: noop }, shareTitle: 'Juazeiro (BA)', download: DOWNLOAD,
    })
    expect(actionButtons(markup)).toEqual([
      { text: 'Recorte: município. Trocar tipo', disabled: false },
      { text: 'Localização: Juazeiro (BA). Trocar território', disabled: false },
      { text: 'Baixar', disabled: false },
      { text: 'Compartilhar', disabled: false },
    ])
    expect(markup).toContain('/images/territorios/icones/compartilhar.svg')
  })

  it('shows the bioma\'s location as a plain badge', () => {
    const markup = html(ReportActions, {
      ...ACTIONS, type: typeOf('bioma'), location: { value: 'Caatinga', onEdit: null }, shareTitle: 'Caatinga', download: DOWNLOAD,
    })
    expect(markup).toContain('<p class="territorios-selo">Localização: <b>Caatinga</b></p>')
    expect(actionButtons(markup).map((b) => b.text)).toEqual(['Recorte: bioma. Trocar tipo', 'Baixar', 'Compartilhar'])
  })

  it('leaves the location out while the territory loads', () => {
    expect(html(ReportActions, { ...ACTIONS, location: undefined })).not.toContain('Localização')
  })
})

describe('ReportBand', () => {
  it('lays the actions beside the titles only when there are some', () => {
    const plain = html(ReportBand, { title: 'Que território você quer conhecer?', headingRef: null })
    expect(plain).not.toContain('territorios-secao-faixa--acoes')
    expect(plain).toContain('<h2 id="territorios-secao-titulo" tabindex="-1" class="territorios-secao-titulo text-h2">')

    const withActions = html(ReportBand, {
      title: 'Juazeiro (BA)', headingRef: null, children: createElement('span', null, 'ações'),
    })
    expect(withActions).toContain('territorios-secao-faixa--acoes')
  })

  it('heads the report with the eyebrow over the title and the subtitle under it', () => {
    const markup = html(ReportBand, {
      title: 'Paraíba', headingRef: null, eyebrow: 'Território', subtitle: 'Recorte paraibano dentro da Caatinga',
      children: createElement('span', null, 'ações'),
    })
    expect(markup).toMatch(
      /<p class="territorios-secao-sobretitulo">Território<\/p><h2 [^>]*>Paraíba<\/h2><p class="territorios-secao-subtitulo">Recorte paraibano dentro da Caatinga<\/p>/,
    )
  })

  it('leaves the eyebrow and the subtitle out of the gallery', () => {
    const markup = html(ReportBand, { title: 'Que território você quer conhecer?', headingRef: null })
    expect(markup).not.toContain('territorios-secao-sobretitulo')
    expect(markup).not.toContain('territorios-secao-subtitulo')
  })
})

describe('ReportTop', () => {
  it('sticks the band and the tabs as one block on the chooser and the report', () => {
    const markup = renderToStaticMarkup(createElement(ReportTop, { stuck: true, children: createElement('p', null, 'faixa') }))
    expect(markup).toBe('<div class="territorios-topo territorios-topo--fixo"><p>faixa</p></div>')
  })

  it('leaves the gallery\'s band in the page\'s flow', () => {
    const markup = renderToStaticMarkup(createElement(ReportTop, { stuck: false, children: createElement('p', null, 'faixa') }))
    expect(markup).toBe('<div class="territorios-topo"><p>faixa</p></div>')
  })
})

describe('PanelNav', () => {
  it('goes back and on to the screens it names', () => {
    const back = { label: 'Território', onClick: noop }
    expect(buttons(html(PanelNav, { back, next: { label: 'Fluxo', onClick: noop } }))).toEqual([
      { text: 'Território', disabled: false },
      { text: 'Fluxo', disabled: false },
    ])
  })

  it('disables the way on until there is somewhere to go, with the grey arrow', () => {
    const markup = html(PanelNav, { back: { label: 'Recorte', onClick: noop }, next: { label: 'Ver relatório', onClick: null } })
    expect(buttons(markup)[1]).toEqual({ text: 'Ver relatório', disabled: true })
    expect(markup).toContain('seta-direita-desabilitada.svg')
  })

  it('lays out the chooser\'s two halves, with no wide variant left', () => {
    const markup = html(PanelNav, { back: { label: 'Recorte', onClick: noop }, next: { label: 'Ver relatório', onClick: noop } })
    expect(markup).toContain('<div class="territorios-painel-nav territorios-no-print">')
    expect(markup).not.toContain('territorios-painel-nav--largo')
    expect(markup).not.toContain('territorios-abas-nav')
  })
})

describe('TabNav', () => {
  it('names the next tab and its question, each way announced', () => {
    const markup = html(TabNav, {
      back: { label: 'Território', onClick: noop },
      next: { label: 'Uso da terra', detail: 'Como estava a cobertura vegetal nativa?', onClick: noop },
    })
    expect(markup).toContain('<div class="territorios-abas-nav territorios-no-print">')
    expect(markup).toContain('<span class="territorios-sr">Anterior: </span>Território')
    expect(markup).toContain('<span class="territorios-sr">Próxima: </span>Uso da terra')
    expect(markup).toContain('Como estava a cobertura vegetal nativa?')
    expect(buttons(markup).map((b) => b.text.startsWith('Anterior: ') || b.text.startsWith('Próxima: '))).toEqual([true, true])
  })

  it('has only the way back on the last tab', () => {
    const markup = html(TabNav, { back: { label: 'Estoque', onClick: noop } })
    expect(buttons(markup)).toEqual([{ text: 'Anterior: Estoque', disabled: false }])
  })
})

describe('MapLegend', () => {
  // CHIRPS v3 as the map paints it: 200 to 1.400 mm.
  const rain = themeLegend('chuva')
  const legend = (marker?: { value: number; label: string } | null) =>
    renderToStaticMarkup(createElement(MapLegend, { legend: rain, marker }))

  it('marks the territory\'s value on the ramp with a tick, named under the ramp', () => {
    const markup = legend({ value: 800, label: 'Traço: 800 mm, média de 2025 no município' })
    expect(markup).toContain('<span class="territorios-mapa-traco" style="left:50%"></span>')
    expect(markup).toMatch(/<span>200<\/span><span>1\.400<\/span><\/span><p class="territorios-mapa-traco-rotulo">Traço: 800 mm, média de 2025 no município<\/p>/)
  })

  it('keeps the tick on the ramp for a value beyond either end', () => {
    expect(legend({ value: 1900, label: 'acima' })).toContain('style="left:100%"')
    expect(legend({ value: 120, label: 'abaixo' })).toContain('style="left:0%"')
  })

  it('draws no tick and no label without a marker', () => {
    for (const markup of [legend(), legend(null)]) {
      expect(markup).toContain('mm de chuva em 2025')
      expect(markup).not.toContain('territorios-mapa-traco')
    }
  })

  it('draws no tick for a value that is not a number, keeping the label', () => {
    const markup = legend({ value: Number.NaN, label: 'Traço: sem dado' })
    expect(markup).not.toContain('class="territorios-mapa-traco"')
    expect(markup).not.toContain('NaN')
    expect(markup).toContain('Traço: sem dado')
  })

  it('lists the classes of a class legend, each with its swatch', () => {
    const markup = renderToStaticMarkup(createElement(MapLegend, { legend: themeLegend('fogo') }))
    expect(markup).toContain('<ul class="territorios-mapa-classes">')
    expect(markup.match(/class="territorios-mapa-cor"/g)).toHaveLength(3)
    expect(markup).toContain('5 vezes ou mais')
  })

  it('names the Território map\'s fill alone, without "Fora da Caatinga", which the map does not paint', () => {
    const markup = renderToStaticMarkup(createElement(MapLegend, { legend: territoryLegend('Dentro da Caatinga (analisada)') }))
    expect(markup).toContain('<li><span class="territorios-mapa-cor" style="background:#587c22"></span>Dentro da Caatinga (analisada)</li>')
    expect(markup.match(/class="territorios-mapa-cor"/g)).toHaveLength(1)
    expect(markup).not.toContain('Fora da Caatinga')
  })
})

describe('YearComparator', () => {
  // Figma 19591:17345, "Comparador de anos (swipe)": the divider and the two pills.
  const props = (over: Partial<YearComparatorProps> = {}): YearComparatorProps => ({
    left: 1985, right: 2025, position: 50, onPosition: noop, onChange: noop, shares: { 1985: 69.2, 2025: 57.38 }, ...over,
  })
  const selects = (markup: string) => [...markup.matchAll(/<select([^>]*)>(.*?)<\/select>/g)].map(([, attrs, inner]) => ({
    label:    /aria-label="([^"]+)"/.exec(attrs)?.[1],
    options:  [...inner.matchAll(/<option value="(\d{4})"[^>]*>(\d{4})<\/option>/g)].map((m) => Number(m[1])),
    selected: /<option value="(\d{4})" selected="">/.exec(inner)?.[1],
  }))

  it('opens on a slider at 50%, from 0 to 100, that names both years and where it stands', () => {
    const markup = html(YearComparator, props())
    const slider = /<div([^>]*role="slider"[^>]*)>/.exec(markup)?.[1] ?? ''
    expect(slider).toContain('aria-label="Divisor entre os anos"')
    expect(slider).toContain('aria-valuemin="0"')
    expect(slider).toContain('aria-valuemax="100"')
    expect(slider).toContain('aria-valuenow="50"')
    expect(slider).toContain('aria-valuetext="1985 à esquerda e 2025 à direita; divisor em 50%"')
    expect(slider).toContain('tabindex="0"')
    expect(slider).toContain('style="left:50%"')
    expect(markup).toContain('class="territorios-mapa-divisor-alca"')
  })

  it('reads a dragged position as a whole percent', () => {
    const slider = /<div([^>]*role="slider"[^>]*)>/.exec(html(YearComparator, props({ left: 1990, right: 2010, position: 37.6 })))?.[1] ?? ''
    expect(slider).toContain('aria-valuenow="38"')
    expect(slider).toContain('aria-valuetext="1990 à esquerda e 2010 à direita; divisor em 38%"')
    expect(slider).toContain('style="left:37.6%"')
  })

  it('offers every year from 1985 to 2025 in each pill, with that year\'s native vegetation', () => {
    const markup = html(YearComparator, props())
    const all = Array.from({ length: 41 }, (_, i) => 1985 + i)
    expect(selects(markup)).toEqual([
      { label: 'Ano à esquerda', options: all, selected: '1985' },
      { label: 'Ano à direita', options: all, selected: '2025' },
    ])
    expectInOrder(markup, ['69% vegetação nativa', '57% vegetação nativa'])
    // Each select is described by its share.
    const described = [...markup.matchAll(/<select[^>]*aria-describedby="([^"]+)"/g)].map((m) => m[1])
    expect(described).toHaveLength(2)
    for (const id of described) expect(markup).toMatch(new RegExp(`id="${id}"[^>]*>\\d+% vegetação nativa<`))
  })

  it('shows a year without its share while the series loads, or where it has none', () => {
    const none: Record<number, number | null>[] = [{}, { 1985: null, 2025: null }]
    for (const shares of none) {
      const markup = html(YearComparator, props({ shares }))
      expect(markup).not.toContain('vegetação nativa')
      expect(markup).not.toContain('aria-describedby')
      expect(selects(markup).map((s) => s.selected)).toEqual(['1985', '2025'])
      expect(markup).not.toMatch(/NaN|undefined|null/)
    }
  })

  it('prints a share under 0,1% as "< 0,1%"', () => {
    expect(html(YearComparator, props({ shares: { 1985: 0.04, 2025: 12.5 } }))).toContain('&lt; 0,1% vegetação nativa')
  })
})

describe('StepIcon', () => {
  it('places an inner glyph at its inset inside the 24 px box', () => {
    const markup = html(StepIcon, { step: 'fluxo' })
    expect(markup).toContain('src="/images/territorios/icones/fluxo.svg"')
    expect(markup).toContain('width="20" height="17" style="top:3px;left:2px"')
  })
})

const NO_BIOME: BiomeReference = {
  stockTotalTc: null, stockDensityTcHa: null, forestSharePct: null, fluxPerForestHaMg: null,
  nativeSharePct: null, nativeSeries: null, fireBurnedSharePct: null, fireRecurrenceSharesPct: null,
  fireAnnualMeanSharePct: null, rainMeanMm: null,
}

/** Juazeiro (BA), the territory of the Figma frames; 6.720 km² as Figma 19254:37456 prints it. */
const JUAZEIRO: TerritoryPayload = {
  recorteId: 'municipios', recorteName: 'Municípios',
  featureId: 'juazeiro', featureName: 'Juazeiro', context: 'BA',
  areaHa: 672_000, biomaAreaHa: 86_000_000, caatingaSharePct: 100,
  bbox: [-40.9, -10.0, -39.9, -9.2], boundary: 'full',
  geometry: { type: 'Polygon', coordinates: [] },
  biome: NO_BIOME,
  areaRank: { position: 40, total: 1210 },
  communities: { indigenous: 0, quilombola: 1, settlement: 4 },
}

const STEP = {
  territory: JUAZEIRO, type: typeOf('municipio'), load: { kind: 'loading' } as const,
  expired: false, onRetry: noop,
}

/** Paraíba as the frames show it: 93% inside the biome, 5th of the 9 states. */
const PARAIBA: TerritoryPayload = {
  ...JUAZEIRO,
  recorteId: 'estados', recorteName: 'Estados',
  featureId: 'paraiba', featureName: 'Paraíba', context: undefined,
  areaHa: 5_236_077, caatingaSharePct: 92.7, areaRank: { position: 5, total: 9 },
}

/** Campina Grande as the frames show it: 591 km², wholly inside the biome, 446th of 1.095. */
const CAMPINA_GRANDE: TerritoryPayload = {
  ...JUAZEIRO, featureId: 'campina-grande', featureName: 'Campina Grande', context: 'PB', areaHa: 59_145,
  areaRank: { position: 446, total: 1095 },
}

/** The biome: no share inside itself, no rank. */
const BIOMA: TerritoryPayload = {
  ...JUAZEIRO,
  recorteId: 'bioma', recorteName: 'Bioma', featureId: 'bioma-caatinga', featureName: 'Bioma Caatinga', context: undefined,
  areaHa: 86_262_610, biomaAreaHa: 86_262_610, caatingaSharePct: null, areaRank: null,
  communities: { indigenous: 40, quilombola: 80, settlement: 1900 },
}

/**
 * Asserts the texts appear in this order in what a sighted visitor reads, the
 * tags dropped; each is looked for after the one before it.
 */
function expectInOrder(markup: string, texts: string[]) {
  const shown = markup.replace(/<[^>]+>/g, '|')
  let at = 0
  for (const t of texts) {
    const found = shown.indexOf(t, at)
    expect(found, `"${t}" after ${JSON.stringify(shown.slice(Math.max(0, at - 40), at))}`).toBeGreaterThanOrEqual(0)
    at = found + t.length
  }
}

/** A rain series from 1985 to 2025, its last year the rainiest. */
const RAIN: ThemeResponse = {
  recorteId: 'municipios', featureId: 'juazeiro', theme: 'chuva', status: 'available', origin: 'zonal', coarseScaleM: null,
  data: { theme: 'chuva', series: Array.from({ length: 41 }, (_, i) => ({ date: `${1985 + i}-01-01`, value: 500 + 10 * i })) },
}

/** A territory's rain, one value a year from 1985. */
function rain(values: (number | null)[]): ThemeResponse {
  return { ...RAIN, data: { theme: 'chuva', series: values.map((value, i) => ({ date: `${1985 + i}-01-01`, value })) } }
}

// Paraíba and Campina Grande, 1985 to 2025, as the API returned them on
// 2026-11-27: the series the two Chuva frames draw (Figma 19591:12116, 19591:13013).
const PB_RAIN_MM = [
  1618.38, 1140.12, 631.43, 875.86, 1043.28, 487.26, 730.21, 706.04, 346.95, 929.05,
  873.66, 916.29, 736.25, 392.12, 656.07, 996.9, 602.7, 860.6, 693.66, 1004.2,
  673.68, 824.76, 692.53, 1115.06, 1159.53, 748.87, 1074.95, 397.9, 651.63, 640.73,
  519.18, 582.13, 624.87, 751.14, 719.99, 1059.04, 585.31, 1009.8, 785.27, 823.13,
  606.02,
]
const CG_RAIN_MM = [
  1063.28, 879.7, 520.13, 805.66, 735.13, 433.02, 584.33, 539.36, 298.83, 682.63,
  595.42, 696.61, 549.23, 296.99, 477.98, 955.53, 621.54, 636.68, 570.0, 912.09,
  588.54, 509.11, 610.32, 765.58, 792.4, 687.48, 1081.6, 428.7, 561.46, 523.93,
  409.86, 485.75, 464.96, 585.16, 570.77, 751.34, 425.54, 793.47, 620.18, 675.78,
  447.03,
]

/** The Caatinga's mean rain, 1985 to 2025 (precomputed.json). */
const RAIN_BIOME: BiomeReference = { ...NO_BIOME, rainMeanMm: 767.26 }
const PARAIBA_RAIN_PAYLOAD: TerritoryPayload = { ...PARAIBA, biome: RAIN_BIOME }
const CAMPINA_GRANDE_RAIN_PAYLOAD: TerritoryPayload = { ...CAMPINA_GRANDE, biome: RAIN_BIOME }

/** One native vegetation share a year from 1985, as the API's land use series. */
const yearly = (values: number[]) => values.map((sharePct, i) => ({ year: 1985 + i, sharePct }))

// Native vegetation, 1985 to 2025 (Figma 19591:12316, 19591:13217).
// Paraíba's two ends are the API's of 2026-11-27 (68,9% and 57,4%); its
// yearly reduction failed that day, so the years between follow the line the
// frame draws. Campina Grande as the API returned it on 2026-11-22, the
// Caatinga from precomputed.json.
const PB_NATIVE = yearly([
  68.92, 69, 69.05, 68.4, 67.6, 66.9, 66.4, 66, 65.6, 65.3, 65, 64.6, 64.3, 64, 64.2, 64.9,
  65.3, 65.4, 65.4, 65.5, 65.5, 65.6, 65.6, 65.6, 65.5, 65.4, 65.2, 64.9, 64.7, 64.6, 64.4, 64.2,
  64, 63.8, 63.6, 63.3, 62.8, 61.9, 60.4, 58.9, 57.38,
])
const CG_NATIVE = yearly([
  34.04, 34.32, 34.33, 32.65, 29.44, 28.42, 28.03, 27.08, 26.43, 26.47, 26.03, 25.1, 24.54, 24.26, 24.36, 25.8,
  28.71, 29.54, 30.36, 31.26, 31.84, 32.19, 32.34, 32.27, 31.38, 32.07, 32.54, 32.62, 32.51, 32.74, 32.94, 33.24,
  33.42, 33.46, 33.22, 33.03, 32.62, 31.87, 32.08, 31.81, 32.25,
])
const BIOME_NATIVE = yearly([
  74.06, 74.07, 73.89, 73.4, 72.8, 72.17, 71.64, 71.12, 70.62, 70.11, 69.79, 69.57, 69.45, 69.12, 69.14, 69.06,
  68.81, 68.63, 68.39, 68.09, 68.01, 67.93, 67.84, 67.66, 67.52, 67.35, 67.12, 66.72, 66.44, 66.32, 66.13, 66.08,
  66.06, 66.03, 65.92, 65.74, 65.38, 64.75, 63.97, 63.39, 62.6,
])

/** The Caatinga's native vegetation (precomputed.json). */
const LAND_USE_BIOME: BiomeReference = {
  ...NO_BIOME, nativeSharePct: { '1985': 74.06124587380222, '2025': 62.59887178552211 }, nativeSeries: BIOME_NATIVE,
}
const PARAIBA_LAND_USE_PAYLOAD: TerritoryPayload = { ...PARAIBA, biome: LAND_USE_BIOME }
const CAMPINA_GRANDE_LAND_USE_PAYLOAD: TerritoryPayload = { ...CAMPINA_GRANDE, biome: LAND_USE_BIOME }

/**
 * A land use answer whose two years' classes give the series' ends: native
 * vegetation (class 3) and pasture (15). `series` is null where its
 * reduction failed.
 */
function landUse(
  native: { year: number; sharePct: number }[],
  series: { year: number; sharePct: number | null }[] | null = native,
): ThemeResponse {
  const share = (year: number) => native.find((p) => p.year === year)!.sharePct
  return {
    recorteId: 'estados', featureId: 'paraiba', theme: 'uso', status: 'available', origin: 'zonal', coarseScaleM: null,
    data: {
      theme: 'uso',
      areas: { '1985': { 3: share(1985), 15: 100 - share(1985) }, '2025': { 3: share(2025), 15: 100 - share(2025) } },
      series,
    },
  }
}

type FireData = Extract<ThemeData, { theme: 'fogo' }>

/** A burned area a year from 1985, in hectares, as the API's fire answer. */
const burned = (values: number[]) => values.map((burnedHa, i) => ({ year: 1985 + i, burnedHa }))

// Paraíba and Campina Grande, 1985 to 2023, as the API returned them on
// 2026-11-28: the answers the two Fogo frames draw (Figma 19591:12454,
// 19591:13358). The biome's from precomputed.json.
const PB_FIRE: FireData = {
  theme: 'fogo', regionAreaHa: 5_236_069.69, burnedOnceHa: 495_190.92,
  recurrenceHa: { once: 340_141.05, twoToFour: 146_259.74, fivePlus: 8_790.13 },
  annual: burned([
    8601.88, 15961.39, 24287.55, 28605.84, 6831.35, 9350.3, 10916.45, 13919.95, 30863.4, 9994.51,
    14875.2, 17041.67, 19083.69, 11984.13, 11504.66, 32705.83, 20923.14, 29434.26, 68704.92, 56846.19,
    27057.32, 24085.55, 15940.42, 25842.58, 16261.3, 7719.25, 4089.81, 9037.71, 3306.77, 5840.1,
    4249.32, 5875.69, 8308.79, 13093.35, 44062.28, 27837.07, 28357.58, 12372.36, 14114.8,
  ]),
}
const CG_FIRE: FireData = {
  theme: 'fogo', regionAreaHa: 59_144.76, burnedOnceHa: 1_863.17,
  recurrenceHa: { once: 1_455.74, twoToFour: 357.68, fivePlus: 49.75 },
  annual: burned([
    20.13, 2.93, 85.23, 64.46, 15.7, 50.28, 165.74, 9.4, 60.5, 48.78,
    69.77, 161.9, 47.49, 27.05, 330.38, 97.47, 173.93, 50.82, 30.86, 232.45,
    136.31, 46.8, 11, 306.81, 135.19, 20.14, 6.74, 56.52, 8.78, 3.64,
    16.14, 14.55, 11.09, 5.23, 0, 6.39, 22.26, 77.78, 48.3,
  ]),
}
const BIOME_FIRE: FireData = {
  theme: 'fogo', regionAreaHa: 86_262_488.8, burnedOnceHa: 10_384_248.2,
  recurrenceHa: { once: 6_361_518.24, twoToFour: 3_548_283.63, fivePlus: 474_446.33 },
  annual: burned([
    183542, 785804, 820716, 336302, 360647, 436362, 213897, 537701, 563299, 402425,
    322840, 328577, 454171, 567620, 424374, 590372, 654115, 469556, 618076, 561390,
    666390, 304919, 736687, 577472, 256415, 523699, 213144, 453607, 218877, 192932,
    804285, 332128, 209317, 342625, 629148, 554327, 898651, 590405, 668615,
  ]),
}

/** The Caatinga's fire (precomputed.json). */
const FIRE_BIOME: BiomeReference = {
  ...NO_BIOME,
  fireBurnedSharePct: 12.037964993028348,
  fireRecurrenceSharesPct: { never: 87.96203500697166, once: 7.3746054989168215, twoToFour: 4.113356427102522, fivePlus: 0.5500030670090056 },
  fireAnnualMeanSharePct: 0.558980579062026,
}
const PARAIBA_FIRE_PAYLOAD: TerritoryPayload = { ...PARAIBA, biome: FIRE_BIOME }
const CAMPINA_GRANDE_FIRE_PAYLOAD: TerritoryPayload = { ...CAMPINA_GRANDE, biome: FIRE_BIOME }

function fire(data: FireData): ThemeResponse {
  return { recorteId: 'estados', featureId: 'paraiba', theme: 'fogo', status: 'available', origin: 'zonal', coarseScaleM: null, data }
}

type StockData = Extract<ThemeData, { theme: 'estoque' }>

// Paraíba and Campina Grande, as the API returned them on 2026-11-28: the
// stock the two Estoque frames draw (Figma 19591:12689, 19591:13583). Only
// the total, the area and the pools are read; the classes stay out.
const PB_STOCK: StockData = {
  theme: 'estoque',
  report: {
    totalTc: 235_324_530.56, areaHa: 5_126_354.82, unit: 't C', classes: [],
    pools: [
      { band: 'b2', label: 'Biomassa aérea', tc: 60_561_468.49 },
      { band: 'b3', label: 'Biomassa subterrânea', tc: 33_029_373.79 },
      { band: 'b4', label: 'Madeira morta', tc: 8_337_705.9 },
      { band: 'b5', label: 'Serrapilheira', tc: 9_027_216.61 },
      { band: 'b6', label: 'Carbono orgânico do solo', tc: 124_368_765.76 },
    ],
  },
}
const CG_STOCK: StockData = {
  theme: 'estoque',
  report: {
    totalTc: 2_720_997.41, areaHa: 59_143.64, unit: 't C', classes: [],
    pools: [
      { band: 'b2', label: 'Biomassa aérea', tc: 742_206.7 },
      { band: 'b3', label: 'Biomassa subterrânea', tc: 385_009.04 },
      { band: 'b4', label: 'Madeira morta', tc: 94_380.75 },
      { band: 'b5', label: 'Serrapilheira', tc: 107_008.19 },
      { band: 'b6', label: 'Carbono orgânico do solo', tc: 1_392_392.74 },
    ],
  },
}

/** The Caatinga's stock (precomputed.json). */
const STOCK_BIOME: BiomeReference = { ...NO_BIOME, stockTotalTc: 4_160_240_473.11, stockDensityTcHa: 55.098642014364884 }
const PARAIBA_STOCK_PAYLOAD: TerritoryPayload = { ...PARAIBA, biome: STOCK_BIOME }
const CAMPINA_GRANDE_STOCK_PAYLOAD: TerritoryPayload = { ...CAMPINA_GRANDE, biome: STOCK_BIOME }

function stock(data: StockData): ThemeResponse {
  return { recorteId: 'estados', featureId: 'paraiba', theme: 'estoque', status: 'available', origin: 'zonal', coarseScaleM: null, data }
}

type FluxData = Extract<ThemeData, { theme: 'fluxo' }>

// Paraíba and Campina Grande, as the API returned them on 2026-11-29: the
// flux the two Fluxo frames draw (Figma 19591:12828, 19591:13723).
const PB_FLUX: FluxData = { theme: 'fluxo', totalMgCo2e: -52_762_971.71, forestAreaHa: 997_279.51, regionAreaHa: 5_236_069.74 }
const CG_FLUX: FluxData = { theme: 'fluxo', totalMgCo2e: -459_753.72, forestAreaHa: 7_925.97, regionAreaHa: 59_144.75 }

/** The Caatinga's tree cover and flux per hectare of trees (precomputed.json). */
const FLUX_BIOME: BiomeReference = { ...NO_BIOME, forestSharePct: 26.777871129590096, fluxPerForestHaMg: -68.1317101317378 }
const PARAIBA_FLUX_PAYLOAD: TerritoryPayload = { ...PARAIBA, biome: FLUX_BIOME }
const CAMPINA_GRANDE_FLUX_PAYLOAD: TerritoryPayload = { ...CAMPINA_GRANDE, biome: FLUX_BIOME }

function flux(data: FluxData | null): ThemeResponse {
  return {
    recorteId: 'estados', featureId: 'paraiba', theme: 'fluxo', status: data ? 'available' : 'no_pixels', origin: 'zonal', coarseScaleM: null, data,
  }
}

/** The text as read, tags dropped without a break: "<b>14 anos</b> foram secos" reads "14 anos foram secos". */
const plainText = (markup: string) => markup.replace(/<[^>]+>/g, '')

describe('ThemeStep', () => {
  it('titles the territory tab with its name over its question, then its cards, then the Caatinga Interativa box', () => {
    const markup = html(ThemeStep, { ...STEP, step: 'territorio' })
    expect(markup).toContain('<h3 id="etapa-territorio-titulo" class="territorios-etapa-titulo" style="color:#587c22" tabindex="-1">')
    expect(markup).toContain('/images/territorios/icones/territorio.svg')
    expect(markup).toMatch(/Território<\/h3><p class="territorios-etapa-pergunta">Onde fica e qual é o tamanho\?<\/p>/)
    expectInOrder(markup, ['Dentro da Caatinga', '100', 'de Juazeiro está na Caatinga', 'Área analisada', '6.720', 'km²', 'Por que o recorte importa?'])
    // The old card, chart title and sentence are not drawn in the frames.
    expect(markup).not.toContain('Quais as principais características do território?')
    expect(markup).not.toContain('Juazeiro é um município localizado na Bahia.')
    expect(markup).not.toContain('Área do território')
    // The ways to the other tabs run under the report (TerritoriosApp), and
    // the glossary button is a link.
    expect(buttons(markup)).toEqual([])
  })

  it('lays out a partial state as Figma 19591:12020 draws Paraíba', () => {
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA, type: typeOf('estado'), step: 'territorio' })
    expectInOrder(markup, [
      'Dentro da Caatinga', '93', '%', 'da Paraíba está na Caatinga',
      'Área analisada', '52.361', 'km²', 'É a parte da Paraíba que está dentro da Caatinga. Só ela entra na análise das próximas abas.',
      '93%', 'Dentro da Caatinga · analisada', '7%', 'Fora da Caatinga · não analisada',
      '6,1%', 'do bioma Caatinga fica na Paraíba',
      '5º', 'maior entre os 9 estados com área na Caatinga',
      'Indígenas', '0', 'terras indígenas na área analisada',
      'Quilombolas', '1', 'território quilombola na área analisada',
      'Assentamentos', '4', 'assentamentos na área analisada',
    ])
    expect(markup).toContain('aria-label="93 por cento"')
    expect(markup).toContain('aria-label="52.361 quilômetros quadrados"')
  })

  it('lays out a municipality wholly inside the biome as Figma 19591:12927 draws Campina Grande', () => {
    const markup = html(ThemeStep, { ...STEP, territory: CAMPINA_GRANDE, step: 'territorio' })
    expectInOrder(markup, [
      'Dentro da Caatinga', '100', '%', 'de Campina Grande está na Caatinga',
      'Área analisada', '591', 'km²', 'É o município inteiro. Tudo entra na análise das próximas abas.',
      '100%', 'Dentro da Caatinga · analisada',
      '446º', 'maior entre os 1.095 municípios',
      '0', 'terras indígenas no município', '1', 'território quilombola no município', '4', 'assentamentos no município',
    ])
    expect(markup).not.toContain('Fora da Caatinga')
    // A municipality enters whole, past the biome edge: its area is no share of the biome.
    expect(markup).not.toContain('do bioma Caatinga fica')
    expect(markup).not.toContain('na área analisada')
  })

  it('shows the part of a municipality outside the biome without calling it "não analisada"', () => {
    const crossing = { ...CAMPINA_GRANDE, caatingaSharePct: 60 }
    const markup = html(ThemeStep, { ...STEP, territory: crossing, step: 'territorio' })
    expectInOrder(markup, ['60', 'de Campina Grande está na Caatinga', 'É o município inteiro.', '60%', 'Dentro da Caatinga', '40%', 'Fora da Caatinga'])
    expect(markup).not.toContain('não analisada')
    expect(markup).not.toContain('Dentro da Caatinga · analisada')
    expect(markup).toContain('terras indígenas no município')
  })

  it('gives the biome its area and its communities, never a share of itself or a rank', () => {
    const markup = html(ThemeStep, { ...STEP, territory: BIOMA, type: typeOf('bioma'), step: 'territorio' })
    expectInOrder(markup, [
      'Área analisada', '862.626', 'km²', 'É o bioma inteiro. Tudo entra na análise das próximas abas.',
      '40', 'terras indígenas no bioma', '80', 'territórios quilombolas no bioma', '1.900', 'assentamentos no bioma',
    ])
    expect(markup).not.toContain('Dentro da Caatinga')
    expect(markup).not.toContain('Fora da Caatinga')
    expect(markup).not.toContain('territorios-kpi-barra')
    expect(markup).not.toContain('territorios-kpi-tile')
    expect(markup).not.toContain('maior entre')
  })

  it('counts no communities inside an indigenous land, which shows none', () => {
    const land = { ...JUAZEIRO, recorteId: 'terras_indigenas', featureName: 'Pankararu', communities: null }
    const markup = html(ThemeStep, { ...STEP, territory: land, type: typeOf('terra_indigena'), step: 'territorio' })
    expect(markup).toContain('É a terra indígena inteira. Tudo entra na análise das próximas abas.')
    expect(markup).not.toContain('territorios-kpi--count')
  })

  it('keeps the area alone, claiming neither whole nor part, where the file carries no share', () => {
    // The indigenous lands' file has no pct_caatinga.
    const land = { ...JUAZEIRO, recorteId: 'terras_indigenas', featureName: 'Pankararu', caatingaSharePct: null, communities: null }
    const markup = html(ThemeStep, { ...STEP, territory: land, type: typeOf('terra_indigena'), step: 'territorio' })
    expectInOrder(markup, ['Área analisada', '6.720', 'km²', 'Por que o recorte importa?'])
    expect(markup).not.toContain('Dentro da Caatinga')
    expect(markup).not.toContain('inteira')
    expect(markup).not.toContain('territorios-kpi-legenda')
    expect(markup).not.toContain('territorios-kpi-barra')
  })

  it('waits for its data under the question, with the Caatinga Interativa box and the source already there', () => {
    const markup = html(ThemeStep, { ...STEP, step: 'chuva' })
    expect(markup).toMatch(/Chuva<\/h3><p class="territorios-etapa-pergunta">2025 foi um ano seco ou chuvoso aqui\?<\/p>/)
    expect(markup).toContain('style="color:#2f6f82"')
    expect(markup).toContain('<p class="territorios-estado" role="status">Carregando os dados</p>')
    expect(markup).toContain('Por que a chuva é relevante na absorção de carbono?')
    expect(markup).toContain('Fonte dos dados: CHIRPS v3 (Funk et al., 2026)')
  })

  it('closes a tab with the Caatinga Interativa box, its glossary term and button, then the source of the data', () => {
    const markup = html(ThemeStep, { ...STEP, step: 'chuva', load: { kind: 'ready', response: RAIN } })
    expect(markup).toContain('Caatinga Interativa')
    expect(markup).toContain('Por que a chuva é relevante na absorção de carbono?')
    // The word that filled {termo} reads as plain text: the button carries the link.
    expect(markup).toContain('Na Caatinga, a chuva é um dos principais fatores que regulam a fotossíntese.')
    expect(markup).toContain('>Fotossíntese<')
    expect(markup).toContain('Entenda como a chuva ajuda a planta a tirar carbono do ar.')
    expect(markup).toMatch(
      /<a [^>]*href="\/glossario\?termo=fotossintese" target="_blank" rel="noopener"[^>]*>Entender a fotossíntese <span class="territorios-sr">\(abre a Caatinga Interativa em nova aba\)<\/span>/,
    )
    expect(markup.match(/<a /g)).toHaveLength(1)
    expect(markup).not.toContain('territorios-porque')
    // Inside the tab's named <section>, an <aside> would be a complementary
    // landmark below the top level (axe's landmark-complementary-is-top-level).
    expect(markup).toContain('<div class="territorios-interativa">')
    expect(markup).not.toContain('<aside')
    expect(markup).toContain('<p class="territorios-fonte">Fonte dos dados: CHIRPS v3 (Funk et al., 2026)</p>')
  })

  it('names the state in the território box and opens the Glossário without a term, which "Bioma Caatinga" lacks', () => {
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA, type: typeOf('estado'), step: 'territorio' })
    expect(markup).toContain('Por que o recorte importa?')
    expect(markup).toContain(
      'Os dados de carbono desta plataforma são calculados para o bioma Caatinga. Saber quanto da Paraíba está dentro dele mostra a que parte do mapa as próximas abas se referem.',
    )
    expect(markup).toContain('>Bioma Caatinga<')
    expect(markup).toMatch(/<a [^>]*href="\/glossario" target="_blank" rel="noopener"[^>]*>Entender o bioma Caatinga </)
    expect(markup).toContain('Fonte dos dados: IBGE (limites territoriais e limite do bioma)')
  })

  it('names the municipality in the flux box', () => {
    const markup = html(ThemeStep, { ...STEP, territory: CAMPINA_GRANDE, step: 'fluxo' })
    expect(markup).toContain('Essas trocas são os fluxos de carbono de Campina Grande.')
    expect(markup).toMatch(/<a [^>]*href="\/glossario\?termo=fluxos-de-carbono"[^>]*>Entender os fluxos de carbono </)
  })

  it('opens the Glossário on the term of the tab, or without one where it has none yet', () => {
    expect(html(ThemeStep, { ...STEP, step: 'uso' })).toMatch(/<a [^>]*href="\/glossario\?termo=degradacao" target="_blank" rel="noopener"[^>]*>Entender a degradação </)
    expect(html(ThemeStep, { ...STEP, step: 'fogo' })).toMatch(/<a [^>]*href="\/glossario" target="_blank" rel="noopener"[^>]*>Entender as queimadas </)
  })

  it('asks the question an editor wrote, with its year filled', () => {
    const copy = { ...territoriosCopyDefaults(), chuva: copyFromEntry(TERRITORIOS_COPY.chuva, { pergunta: 'Choveu em {anoFinal}?' }) }
    expect(html(ThemeStep, { ...STEP, step: 'chuva' }, copy)).toContain('Choveu em 2025?')
  })

  it('lays out the rain of Paraíba as Figma 19591:12116 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_RAIN_PAYLOAD, type: typeOf('estado'), step: 'chuva', load: { kind: 'ready', response: rain(PB_RAIN_MM) },
    })
    expectInOrder(markup, [
      'Paraíba em 2025', 'Ano seco', '606', 'mm', 'de chuva em 2025, 23% abaixo da média histórica da Paraíba',
      'Média histórica', '787', 'mm', 'chuva média por ano da Paraíba dentro da Caatinga, de 1985 a 2025',
      'Média histórica da Caatinga', '767', 'mm', 'a média daqui é próxima à do bioma',
      'Posição de 2025', '9º', 'mais seco entre os 41 anos medidos',
      'Como esse ano é classificado?',
      'Cada ano é comparado com os outros anos da Paraíba: os 14 mais secos são classificados como secos, os 13 do meio como normais e os 14 mais chuvosos como chuvosos.',
      'Seco', 'abaixo de 662 mm', 'Normal', '662 a 869 mm', 'Chuvoso', 'acima de 869 mm', 'Paraíba: 606 mm',
      'Como foi a chuva ano a ano?', 'Cada barra é um ano, de 1985 a 2025.',
      '1985', 'Chuvoso', '1.618 mm', '106% acima da média histórica da Paraíba', 'Ano mais chuvoso',
    ])
    const shown = plainText(markup)
    expect(shown).toContain('Média histórica da Paraíba na Caatinga: 787 mm')
    expect(shown).toContain('14 anos foram secos')
    expect(shown).toContain('13 anos foram normais')
    expect(shown).toContain('14 anos foram chuvosos')
    // The year's figure in its class's color, the rank in the frame's green, read in words.
    expect(markup).toContain('style="color:#8f5429" role="img" aria-label="606 milímetros"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="9º"')
    // The rainiest year is the chart's default, outlined, and the one Tab reaches.
    expect(markup).toMatch(/class="tg-ybar tg-ybar--selected"[^>]*aria-label="1985: 1.618 mm, chuvoso" tabindex="0"/)
    expect(markup.match(/role="img" aria-label="\d{4}: /g)).toHaveLength(41)
    // The bars' group is named by its question, the keys read after it.
    const labelledBy = /<div role="group" aria-labelledby="([^"]+)"/.exec(markup)![1]
    expect(markup).toContain(`<h4 id="${labelledBy}" class="tg-section-title">Como foi a chuva ano a ano?</h4>`)
    // The old answer, strip and chart titles are not drawn in the frames.
    expect(markup).not.toContain('A chuva ficou')
    expect(markup).not.toContain('Como foi a classificação ao longo do tempo?')
    expect(markup).not.toContain('tg-strip')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('lays out the rain of Campina Grande as Figma 19591:13013 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: CAMPINA_GRANDE_RAIN_PAYLOAD, step: 'chuva', load: { kind: 'ready', response: rain(CG_RAIN_MM) },
    })
    expectInOrder(markup, [
      'Campina Grande em 2025', 'Ano seco', '447', 'mm', 'de chuva em 2025, 28% abaixo da média histórica de Campina Grande',
      'Média histórica', '625', 'chuva média por ano de Campina Grande dentro da Caatinga, de 1985 a 2025',
      'Média histórica da Caatinga', '767', 'a média daqui é menor que a do bioma',
      'Posição de 2025', '7º', 'mais seco entre os 41 anos medidos',
      'Cada ano é comparado com os outros anos de Campina Grande:',
      'abaixo de 543 mm', '543 a 680 mm', 'acima de 680 mm', 'Campina Grande: 447 mm',
      '2011', 'Chuvoso', '1.082 mm', '73% acima da média histórica de Campina Grande', 'Ano mais chuvoso',
    ])
    expect(plainText(markup)).toContain('Média histórica de Campina Grande na Caatinga: 625 mm')
  })

  it('does not place a municipality crossing the biome edge "dentro da Caatinga", since it is measured whole', () => {
    const crossing = { ...CAMPINA_GRANDE_RAIN_PAYLOAD, caatingaSharePct: 60 }
    const markup = html(ThemeStep, { ...STEP, territory: crossing, step: 'chuva', load: { kind: 'ready', response: rain(CG_RAIN_MM) } })
    expect(markup).toContain('chuva média por ano de Campina Grande, de 1985 a 2025')
    expect(plainText(markup)).toContain('Média histórica de Campina Grande: 625 mm')
    expect(markup).not.toContain('dentro da Caatinga')
    expect(markup).not.toContain('na Caatinga:')
  })

  it('says "sem dado" where CHIRPS has no pixel, with no card and no chart', () => {
    const none: ThemeResponse = { ...rain(PB_RAIN_MM), status: 'no_pixels', data: null }
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA_RAIN_PAYLOAD, type: typeOf('estado'), step: 'chuva', load: { kind: 'ready', response: none } })
    expect(markup).toContain('Sem dado de chuva aqui.')
    expect(markup).not.toContain('territorios-kpi')
    expect(markup).not.toContain('role="group"')
    expect(markup).not.toContain('Como foi a chuva ano a ano?')
    expect(markup).not.toContain('Como esse ano é classificado?')
    // The box and the source still close the tab.
    expect(markup).toContain('Fonte dos dados: CHIRPS v3 (Funk et al., 2026)')
  })

  it('keeps the series and the means when 2025 has no data, saying so in place of the year\'s cards', () => {
    const values = [...PB_RAIN_MM.slice(0, -1), null]
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_RAIN_PAYLOAD, type: typeOf('estado'), step: 'chuva', load: { kind: 'ready', response: rain(values) },
    })
    expectInOrder(markup, [
      'Sem dado de 2025 aqui.',
      'Média histórica', 'chuva média por ano da Paraíba dentro da Caatinga, de 1985 a 2024',
      'Média histórica da Caatinga',
      'Como esse ano é classificado?', 'Seco', 'Normal', 'Chuvoso',
      'Como foi a chuva ano a ano?', 'Cada barra é um ano, de 1985 a 2024.', '1985',
    ])
    expect(markup).not.toContain('Paraíba em 2025')
    expect(markup).not.toContain('Posição de 2025')
    expect(markup).not.toContain('tg-class-pointer')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('gives the biome its own rain, with no card comparing the Caatinga with itself', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...BIOMA, biome: RAIN_BIOME }, type: typeOf('bioma'), step: 'chuva', load: { kind: 'ready', response: rain(PB_RAIN_MM) },
    })
    expectInOrder(markup, [
      'Caatinga em 2025', 'Ano seco', '606',
      'Média histórica', '787', 'chuva média por ano da Caatinga, de 1985 a 2025',
      'Posição de 2025', '9º',
      'Cada ano é comparado com os outros anos da Caatinga:', 'Caatinga: 606 mm',
    ])
    expect(markup).not.toContain('<p class="territorios-kpi-rotulo">Média histórica da Caatinga</p>')
    expect(markup).not.toContain('do bioma')
    expect(markup).not.toContain('dentro da Caatinga')
    expect(plainText(markup)).toContain('Média histórica da Caatinga: 787 mm')
  })

  it('lays out the land use of Paraíba as Figma 19591:12316 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_LAND_USE_PAYLOAD, type: typeOf('estado'), step: 'uso', load: { kind: 'ready', response: landUse(PB_NATIVE) },
    })
    expectInOrder(markup, [
      'Como estava a cobertura vegetal nativa?',
      'Paraíba em 2025', '57', '%', 'da Paraíba com vegetação nativa',
      'Caatinga em 2025', '63', '%', 'do bioma com vegetação nativa',
      'Quanto a vegetação nativa mudou?', 'Parte da Paraíba com vegetação nativa em cada ano, de 1985 a 2025.',
      '2025', '57%', 'Paraíba', '63%', 'Caatinga', 'No mapa',
      'Paraíba:', 'de 69% para 57%', 'Caatinga:', 'de 74% para 63%',
      'Por que o uso da terra importa?',
    ])
    const shown = plainText(markup)
    expect(shown).toContain('Paraíba: de 69% para 57%')
    expect(shown).toContain('Caatinga: de 74% para 63%')
    // The territory's figure in the stock green, the Caatinga's in the anchor green, as drawn; read in words.
    expect(markup).toContain('style="color:#27725b" role="img" aria-label="57 por cento"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="63 por cento"')
    // 2025, the year the map draws, is the chart's default: marked, read with both values, and the one Tab reaches.
    expect(markup).toMatch(/class="tg-yline tg-yline--selected"[^>]*aria-label="2025: Paraíba 57%, Caatinga 63%" tabindex="0"/)
    expect(markup).toContain('aria-label="1985: Paraíba 69%, Caatinga 74%"')
    expect(markup.match(/role="img" aria-label="\d{4}: /g)).toHaveLength(41)
    expect(markup.match(/class="tg-ylines-path[^"]*"/g)).toHaveLength(2)
    // The years' group is named by its question, the keys read after it.
    const labelledBy = /<div role="group" aria-labelledby="([^"]+)"/.exec(markup)![1]
    expect(markup).toContain(`<h4 id="${labelledBy}" class="tg-section-title">Quanto a vegetação nativa mudou?</h4>`)
    // The old figure, sentence and chart are not drawn in the frames.
    expect(markup).not.toContain('pontos percentuais')
    expect(markup).not.toContain('tg-step-figure')
    expect(markup).not.toContain('tg-lines')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('lays out the land use of Campina Grande as Figma 19591:13217 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: CAMPINA_GRANDE_LAND_USE_PAYLOAD, step: 'uso', load: { kind: 'ready', response: landUse(CG_NATIVE) },
    })
    expectInOrder(markup, [
      'Campina Grande em 2025', '32', '%', 'de Campina Grande com vegetação nativa',
      'Caatinga em 2025', '63', '%', 'do bioma com vegetação nativa',
      'Quanto a vegetação nativa mudou?', 'Parte de Campina Grande com vegetação nativa em cada ano, de 1985 a 2025.',
      '2025', '32%', 'Campina Grande', '63%', 'Caatinga', 'No mapa',
    ])
    expect(plainText(markup)).toContain('Campina Grande: de 34% para 32%')
    expect(plainText(markup)).toContain('Caatinga: de 74% para 63%')
  })

  it('keeps the cards without the chart when the yearly series failed', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_LAND_USE_PAYLOAD, type: typeOf('estado'), step: 'uso', load: { kind: 'ready', response: landUse(PB_NATIVE, null) },
    })
    expectInOrder(markup, ['Paraíba em 2025', '57', 'Caatinga em 2025', '63', 'Por que o uso da terra importa?'])
    expect(markup).not.toContain('Quanto a vegetação nativa mudou?')
    expect(markup).not.toContain('role="group"')
    expect(markup).not.toContain('tg-ylines')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('keeps the cards without the chart when no year of the series has a value', () => {
    const empty = PB_NATIVE.map((p) => ({ year: p.year, sharePct: null }))
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_LAND_USE_PAYLOAD, type: typeOf('estado'), step: 'uso', load: { kind: 'ready', response: landUse(PB_NATIVE, empty) },
    })
    expectInOrder(markup, ['Paraíba em 2025', '57', 'Caatinga em 2025', '63', 'Por que o uso da terra importa?'])
    expect(markup).not.toContain('Quanto a vegetação nativa mudou?')
    expect(markup).not.toContain('tg-ylines')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  // Figma 19591:13217 draws the comparator's two years on the chart.
  it('marks the two years the map compares on the chart, 1985 and 2025 by default', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: CAMPINA_GRANDE_LAND_USE_PAYLOAD, step: 'uso', load: { kind: 'ready', response: landUse(CG_NATIVE) },
    })
    expect(markup.match(/class="tg-ylines-mark"/g)).toHaveLength(2)
    expect(markup).toContain('<span class="tg-ylines-mark" style="left:0%">')
    expect(markup).toContain('<span class="tg-ylines-mark" style="left:100%">')
    expect([...markup.matchAll(/class="tg-ylines-mark-label[^"]*"[^>]*>(\d{4})</g)].map((m) => m[1])).toEqual(['1985', '2025'])
  })

  describe('with the years the map compares', () => {
    const at = (selectedYears: readonly [number, number]) => html(ThemeStep, {
      ...STEP, territory: PARAIBA_LAND_USE_PAYLOAD, type: typeOf('estado'), step: 'uso',
      load: { kind: 'ready', response: landUse(PB_NATIVE) }, mapYears: selectedYears,
    })
    /** The summary row over the chart: its year, its values and its note. */
    const summaryRow = (markup: string) => plainText(/<div class="tg-summary">.*?<\/div>/.exec(markup)?.[0] ?? '')

    it('marks both years on the chart', () => {
      const markup = at([1990, 2010])
      expect([...markup.matchAll(/class="tg-ylines-mark-label[^"]*"[^>]*>(\d{4})</g)].map((m) => m[1])).toEqual(['1990', '2010'])
      expect(markup).toContain('<span class="tg-ylines-mark" style="left:12.5%">')
      expect(markup).toContain('<span class="tg-ylines-mark" style="left:62.5%">')
    })

    // Figma 19591:17345: "Os números do cartão e da pílula atualizam ao trocar o ano".
    it('opens the summary row on the right year, marked "No mapa", the cards staying on 2025', () => {
      const markup = at([1985, 2000])
      expect(summaryRow(markup)).toBe('200065%Paraíba69%CaatingaNo mapa')
      expect(markup).toMatch(/class="tg-yline tg-yline--selected"[^>]*aria-label="2000: Paraíba 65%, Caatinga 69%" tabindex="0"/)
      expectInOrder(markup, ['Paraíba em 2025', '57', 'Caatinga em 2025', '63', 'Quanto a vegetação nativa mudou?'])
    })

    it('leaves the summary row alone when only the left year changes', () => {
      expect(summaryRow(at([1990, 2025]))).toBe('202557%Paraíba63%CaatingaNo mapa')
    })

    it('falls back to 2025 when the right year is not on the chart', () => {
      expect(summaryRow(at([1985, 1900]))).toBe('202557%Paraíba63%Caatinga')
    })
  })

  it('says "sem dado" where MapBiomas has no pixel, with no card and no chart', () => {
    const none: ThemeResponse = { ...landUse(PB_NATIVE), status: 'no_pixels', data: null }
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA_LAND_USE_PAYLOAD, type: typeOf('estado'), step: 'uso', load: { kind: 'ready', response: none } })
    expect(markup).toContain('Sem dado de uso da terra aqui.')
    expect(markup).not.toContain('territorios-kpi')
    expect(markup).not.toContain('role="group"')
    expect(markup).not.toContain('Quanto a vegetação nativa mudou?')
    expect(markup).toContain('Fonte dos dados: MapBiomas, coleção 11')
  })

  it('gives the biome one card and one line, never the Caatinga against itself', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...BIOMA, biome: LAND_USE_BIOME }, type: typeOf('bioma'), step: 'uso', load: { kind: 'ready', response: landUse(BIOME_NATIVE) },
    })
    expectInOrder(markup, [
      'Caatinga em 2025', '63', '%', 'da Caatinga com vegetação nativa',
      'Parte da Caatinga com vegetação nativa em cada ano, de 1985 a 2025.',
      '2025', '63%', 'Caatinga', 'No mapa',
    ])
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
    expect(markup).toContain('style="color:#27725b" role="img" aria-label="63 por cento"')
    expect(markup.match(/class="tg-ylines-path[^"]*"/g)).toHaveLength(1)
    expect(markup).not.toContain('tg-ylines-path--dashed')
    expect(markup).toContain('aria-label="2025: Caatinga 63%"')
    expect(plainText(markup).match(/Caatinga: de 74% para 63%/g)).toHaveLength(1)
    expect(markup).not.toContain('do bioma com vegetação nativa')
  })

  it('lays out the fire of Paraíba as Figma 19591:12454 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_FIRE_PAYLOAD, type: typeOf('estado'), step: 'fogo', load: { kind: 'ready', response: fire(PB_FIRE) },
    })
    expectInOrder(markup, [
      'Como o fogo afetou a Paraíba ao longo do tempo?',
      'Paraíba', '9,5', '%', 'da área queimou ao menos uma vez entre 1985 e 2023',
      'Caatinga', '12', '%', 'da área queimou ao menos uma vez no mesmo período',
      'Quanto da Paraíba queimou ao longo do tempo?',
      'Cada barra é um ano, de 1985 a 2023. É a parte da área que queimou naquele ano.',
      '2003', '1,3%', 'da área queimou, acima da média anual da Caatinga', 'Ano com mais fogo',
      'Área queimada no ano', 'Média anual da Caatinga:', '0,6%',
      'Quantas vezes o fogo atingiu a Paraíba?', 'Parte da área por número de anos com fogo, de 1985 a 2023.',
      'Paraíba', 'Caatinga',
      'Nunca queimou', '91%', '88%',
      '1 vez', '6,5%', '7,4%',
      '2 a 4 vezes', '2,8%', '4,1%',
      '5 vezes ou mais', '0,2%', '0,6%',
      'Por que o fogo importa?',
    ])
    const shown = plainText(markup)
    expect(shown).toContain('Média anual da Caatinga: 0,6%')
    // The territory's figure in the tab's color, the Caatinga's in the anchor green, as drawn; read in words.
    expect(markup).toContain('style="color:#c2561f" role="img" aria-label="9,5 por cento"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="12 por cento"')
    // The year with most fire is the chart's default: outlined, read with its share, and the one Tab reaches.
    expect(markup).toMatch(/class="tg-ybar tg-ybar--selected"[^>]*aria-label="2003: 1,3%" tabindex="0"/)
    expect(markup.match(/role="img" aria-label="\d{4}: /g)).toHaveLength(39)
    expect(markup).toContain('style="background:#d9702b"')
    // The axis of the frame, 0 to 1,5% by 0,3, and the Caatinga's mean across it.
    expect([...markup.matchAll(/<span style="bottom:[\d.]+%">([^<]+)<\/span>/g)].map((m) => m[1]))
      .toEqual(['0,0%', '0,3%', '0,6%', '0,9%', '1,2%', '1,5%'])
    expect(markup).toContain('class="tg-ybars-mean"')
    // The bars' group is named by its question, the table by its own.
    const labelledBy = /<div role="group" aria-labelledby="([^"]+)"/.exec(markup)![1]
    expect(markup).toContain(`<h4 id="${labelledBy}" class="tg-section-title">Quanto da Paraíba queimou ao longo do tempo?</h4>`)
    const tableBy = /<table class="territorios-tabela" aria-labelledby="([^"]+)"/.exec(markup)![1]
    expect(markup).toContain(`<h4 id="${tableBy}" class="tg-section-title">Quantas vezes o fogo atingiu a Paraíba?</h4>`)
    // Two recurrence bars, the territory's over the Caatinga's, hidden from a screen reader, which reads the table.
    expect([...markup.matchAll(/<span class="tg-levels-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(['Paraíba', 'Caatinga'])
    expect(markup).toMatch(/<div class="tg-levels tg-graphic" aria-hidden="true">/)
    expect(markup).toContain('<th scope="col">Paraíba</th><th scope="col">Caatinga</th>')
    // The old charts, their answer and their titles are not drawn in the frames.
    expect(markup).not.toContain('Para esse mesmo período')
    expect(markup).not.toContain('tg-yearbars')
    expect(markup).not.toContain('tg-levels-legend')
    expect(markup).not.toContain('tg-step-figure')
    expect(markup).not.toContain('Quanto do território queimou')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('lays out the fire of Campina Grande as Figma 19591:13358 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: CAMPINA_GRANDE_FIRE_PAYLOAD, step: 'fogo', load: { kind: 'ready', response: fire(CG_FIRE) },
    })
    expectInOrder(markup, [
      'Como o fogo afetou Campina Grande ao longo do tempo?',
      'Campina Grande', '3,2', '%', 'da área queimou ao menos uma vez entre 1985 e 2023',
      'Caatinga', '12', '%', 'da área queimou ao menos uma vez no mesmo período',
      'Quanto de Campina Grande queimou ao longo do tempo?',
      // 0,559% against the Caatinga's 0,559%: within 10% of the mean reads "igual à".
      '1999', '0,6%', 'da área queimou, igual à média anual da Caatinga', 'Ano com mais fogo',
      'Quantas vezes o fogo atingiu Campina Grande?',
      'Nunca queimou', '97%', '88%',
      '1 vez', '2,5%', '7,4%',
      '2 a 4 vezes', '0,6%', '4,1%',
      '5 vezes ou mais', '&lt; 0,1%', '0,6%',
    ])
    expect([...markup.matchAll(/<span style="bottom:[\d.]+%">([^<]+)<\/span>/g)].map((m) => m[1]))
      .toEqual(['0,0%', '0,2%', '0,4%', '0,6%'])
    expect(markup).toMatch(/class="tg-ybar tg-ybar--selected"[^>]*aria-label="1999: 0,6%" tabindex="0"/)
    // 2019 burned nothing: its place stays, read as 0%.
    expect(markup).toContain('aria-label="2019: 0%"')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('keeps the cards where nothing burned, saying so in place of the chart and the table', () => {
    const none: FireData = {
      ...CG_FIRE, burnedOnceHa: 0, recurrenceHa: { once: 0, twoToFour: 0, fivePlus: 0 }, annual: CG_FIRE.annual.map((a) => ({ ...a, burnedHa: 0 })),
    }
    const markup = html(ThemeStep, { ...STEP, territory: CAMPINA_GRANDE_FIRE_PAYLOAD, step: 'fogo', load: { kind: 'ready', response: fire(none) } })
    expectInOrder(markup, [
      'Campina Grande', '0', '%', 'da área queimou ao menos uma vez entre 1985 e 2023',
      'Caatinga', '12', '%', 'da área queimou ao menos uma vez no mesmo período',
      'Nenhuma área queimada registrada de 1985 a 2023.',
      'Por que o fogo importa?',
    ])
    expect(markup).toContain('style="color:#c2561f" role="img" aria-label="0 por cento"')
    expect(markup).not.toContain('role="group"')
    expect(markup).not.toContain('<table')
    expect(markup).not.toContain('Quantas vezes o fogo atingiu')
    expect(markup).toContain('Fonte dos dados: MapBiomas Fogo, coleção 3')
  })

  // Within 10% of the mean but printed apart, 0,5% beside 0,6%, the year is below it, not "igual à".
  it('says "igual à" only where the year and the mean print the same', () => {
    const lower: FireData = { ...CG_FIRE, annual: CG_FIRE.annual.map((a) => (a.year === 1999 ? { ...a, burnedHa: 300 } : a)) }
    const markup = html(ThemeStep, { ...STEP, territory: CAMPINA_GRANDE_FIRE_PAYLOAD, step: 'fogo', load: { kind: 'ready', response: fire(lower) } })
    expectInOrder(markup, ['2008', '0,5%', 'da área queimou, abaixo da média anual da Caatinga', 'Ano com mais fogo', 'Média anual da Caatinga:', '0,6%'])
    expect(markup).not.toContain('igual à')
  })

  it('says "sem dado" where MapBiomas Fogo has no pixel, with no card and no chart', () => {
    const none: ThemeResponse = { ...fire(PB_FIRE), status: 'no_pixels', data: null }
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA_FIRE_PAYLOAD, type: typeOf('estado'), step: 'fogo', load: { kind: 'ready', response: none } })
    expect(markup).toContain('Sem dado de fogo aqui.')
    expect(markup).not.toContain('territorios-kpi')
    expect(markup).not.toContain('role="group"')
    expect(markup).not.toContain('<table')
    expect(markup).toContain('Fonte dos dados: MapBiomas Fogo, coleção 3')
  })

  it('leaves the mean and the Caatinga out where the biome has no fire figures', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...PARAIBA, biome: NO_BIOME }, type: typeOf('estado'), step: 'fogo', load: { kind: 'ready', response: fire(PB_FIRE) },
    })
    expectInOrder(markup, ['Paraíba', '9,5', '2003', '1,3%', 'da área queimou', 'Ano com mais fogo', 'Área queimada no ano', 'Nunca queimou', '91%'])
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
    expect(markup).not.toContain('média anual')
    expect(markup).not.toContain('Média anual')
    expect(markup).not.toContain('tg-ybars-mean')
    expect(markup).not.toContain('>Caatinga<')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('gives the biome one card, one bar and one column, never the Caatinga against itself', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...BIOMA, biome: FIRE_BIOME }, type: typeOf('bioma'), step: 'fogo', load: { kind: 'ready', response: fire(BIOME_FIRE) },
    })
    expectInOrder(markup, [
      'Caatinga', '12', '%', 'da área queimou ao menos uma vez entre 1985 e 2023',
      'Quanto da Caatinga queimou ao longo do tempo?',
      // The year against the biome's own yearly mean, as the rain's against its own.
      '2021', '1,0%', 'da área queimou, acima da média anual da Caatinga', 'Ano com mais fogo',
      'Média anual da Caatinga:', '0,6%',
      'Quantas vezes o fogo atingiu a Caatinga?',
      'Nunca queimou', '88%', '1 vez', '7,4%',
    ])
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
    expect(markup).toContain('style="color:#c2561f" role="img" aria-label="12 por cento"')
    expect(markup).not.toContain('no mesmo período')
    expect([...markup.matchAll(/<span class="tg-levels-name">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(['Caatinga'])
    expect(markup.match(/<th scope="col">/g)).toHaveLength(1)
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })
})


describe('ThemeStep, Estoque', () => {
  it('lays out the stock of Paraíba as Figma 19591:12689 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: PARAIBA_STOCK_PAYLOAD, type: typeOf('estado'), step: 'estoque', load: { kind: 'ready', response: stock(PB_STOCK) },
    })
    expectInOrder(markup, [
      'Quanto carbono haveria na vegetação e no solo se a área mantivesse sua cobertura natural?',
      'Estoque total da Paraíba', '235', 'milhões', 'de toneladas de carbono',
      'Como a Paraíba se compara à Caatinga?', 'Toneladas de carbono por hectare.',
      'Paraíba', '46', 't/ha', 'de carbono em cada hectare',
      'Caatinga', '55', 't/ha', 'de carbono em cada hectare',
      'Onde está o carbono?', 'Como o estoque se divide entre o solo e as partes da vegetação.',
      'Do estoque', 'Toneladas',
      'Carbono orgânico do solo', '53%', '124 milhões',
      'Biomassa aérea', '26%', '60,6 milhões',
      'Biomassa subterrânea', '14%', '33,0 milhões',
      'Serrapilheira', '4%', '9,0 milhões',
      'Madeira morta', '3%', '8,3 milhões',
      'Por que o estoque de carbono importa?',
    ])
    // The total and the territory's figure in the tab's color, the Caatinga's in the anchor green, as drawn; read in words.
    expect(markup).toContain('style="color:#27725b" role="img" aria-label="235 milhões"')
    expect(markup).toContain('style="color:#27725b" role="img" aria-label="46 toneladas por hectare"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="55 toneladas por hectare"')
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(3)
    // The pair under its question, a heading of the tab.
    expect(markup).toContain('<h4 class="tg-section-title">Como a Paraíba se compara à Caatinga?</h4>')
    // One segment per pool, in the table's order, hidden from a screen reader, which reads the table.
    expect([...markup.matchAll(/class="tg-composition-seg" style="background:(#[0-9a-f]{6})/g)].map((m) => m[1]))
      .toEqual(['#7a5230', '#2e7554', '#8cc084', '#d9b36c', '#b0623a'])
    expect(markup).toContain('<div class="tg-composition-bar tg-graphic" aria-hidden="true">')
    // The table is named by its question.
    const tableBy = /<table class="territorios-tabela territorios-tabela--composicao" aria-labelledby="([^"]+)"/.exec(markup)![1]
    expect(markup).toContain(`<h4 id="${tableBy}" class="tg-section-title">Onde está o carbono?</h4>`)
    expect(markup).toContain('Fonte dos dados: Quarto Inventário Nacional (MCTI, 2020)')
    // The old figure, its bars and their title are not drawn in the frames.
    expect(markup).not.toContain('tg-step-figure')
    expect(markup).not.toContain('tg-pair')
    expect(markup).not.toContain('Como o território se compara à Caatinga?')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('lays out the stock of Campina Grande as Figma 19591:13583 draws it', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: CAMPINA_GRANDE_STOCK_PAYLOAD, step: 'estoque', load: { kind: 'ready', response: stock(CG_STOCK) },
    })
    expectInOrder(markup, [
      'Estoque total de Campina Grande', '2,7', 'milhões', 'de toneladas de carbono',
      'Como Campina Grande se compara à Caatinga?', 'Toneladas de carbono por hectare.',
      'Campina Grande (PB)', '46', 't/ha', 'de carbono em cada hectare',
      'Caatinga', '55', 't/ha',
      'Onde está o carbono?',
      'Carbono orgânico do solo', '51%', '1,4 milhão',
      'Biomassa aérea', '27%', '742 mil',
      'Biomassa subterrânea', '14%', '385 mil',
      'Serrapilheira', '4%', '107 mil',
      'Madeira morta', '4%', '94 mil',
    ])
    expect(markup).toContain('aria-label="2,7 milhões"')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('says "sem dado" alone where the inventory has no stock, with no card, bar or table', () => {
    const empty: StockData = { theme: 'estoque', report: { totalTc: 0, areaHa: 0, unit: 't C', pools: [], classes: [] } }
    for (const response of [stock(empty), { ...stock(PB_STOCK), status: 'no_pixels', data: null } as ThemeResponse]) {
      const markup = html(ThemeStep, { ...STEP, territory: PARAIBA_STOCK_PAYLOAD, type: typeOf('estado'), step: 'estoque', load: { kind: 'ready', response } })
      expect(markup).toContain('Sem dado de carbono para esta área.')
      expect(markup).not.toContain('territorios-kpi')
      expect(markup).not.toContain('tg-composition')
      expect(markup).not.toContain('<table')
      expect(markup).not.toContain('Onde está o carbono?')
      expect(markup).not.toContain('se compara à Caatinga')
      expect(markup).toContain('Fonte dos dados: Quarto Inventário Nacional (MCTI, 2020)')
      expect(markup).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('leaves the composition out where the report has no pool, keeping the cards', () => {
    const noPools: StockData = { theme: 'estoque', report: { ...PB_STOCK.report, pools: [] } }
    const markup = html(ThemeStep, { ...STEP, territory: PARAIBA_STOCK_PAYLOAD, type: typeOf('estado'), step: 'estoque', load: { kind: 'ready', response: stock(noPools) } })
    expectInOrder(markup, ['Estoque total da Paraíba', '235', 'Como a Paraíba se compara à Caatinga?', 'Paraíba', '46', 'Caatinga', '55'])
    expect(markup).not.toContain('Onde está o carbono?')
    expect(markup).not.toContain('<table')
  })

  it('gives a territory its own card per hectare alone, under no question, where the biome has no figure', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...PARAIBA, biome: NO_BIOME }, type: typeOf('estado'), step: 'estoque', load: { kind: 'ready', response: stock(PB_STOCK) },
    })
    expectInOrder(markup, ['Estoque total da Paraíba', '235', 'Paraíba', '46', 't/ha', 'Onde está o carbono?', '53%'])
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(2)
    expect(markup).not.toContain('se compara à Caatinga')
    expect(markup).not.toContain('>Caatinga<')
  })

  it('gives the biome its own total and one card per hectare, never the Caatinga against itself', () => {
    const markup = html(ThemeStep, {
      ...STEP, territory: { ...BIOMA, biome: STOCK_BIOME }, type: typeOf('bioma'), step: 'estoque', load: { kind: 'ready', response: stock(PB_STOCK) },
    })
    expectInOrder(markup, ['Estoque total da Caatinga', '235', 'milhões', 'Caatinga', '46', 't/ha', 'Onde está o carbono?', '53%'])
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(2)
    expect(markup).not.toContain('se compara à Caatinga')
    expect(markup).not.toContain('aria-label="55 toneladas por hectare"')
    expect(markup).toContain('style="color:#27725b" role="img" aria-label="46 toneladas por hectare"')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })
})

describe('ThemeStep, Fluxo', () => {
  const fluxStep = (territory: TerritoryPayload, response: ThemeResponse, type = typeOf('municipio')) =>
    html(ThemeStep, { ...STEP, territory, type, step: 'fluxo', load: { kind: 'ready', response } })

  it('lays out the flux of Paraíba as Figma 19591:12828 draws it', () => {
    const markup = fluxStep(PARAIBA_FLUX_PAYLOAD, flux(PB_FLUX), typeOf('estado'))
    expectInOrder(markup, [
      'As áreas com árvores tiraram ou lançaram carbono do ar?',
      'Saldo das áreas com árvores', 'Tirou carbono do ar', '53', 'milhões',
      'de toneladas de CO₂e. As áreas com árvores tiraram mais carbono do que lançaram.',
      'Quanto da área tem árvores?', 'Parte da área coberta por árvores, de 0% a 100%.',
      'Paraíba', '19', '%', 'Caatinga', '27', '%',
      'Quanto carbono em cada hectare com árvores?', 'Toneladas de CO₂e tirados do ar por hectare com árvores.',
      'Paraíba', '53', 't/ha', 'de CO₂e por hectare com árvores',
      'Caatinga', '68', 't/ha', 'de CO₂e por hectare com árvores',
      'Por que o fluxo de carbono importa?',
    ])
    // The balance across the column in its class's color, the class tagged at its top right; read in words.
    expect(markup).toContain('class="territorios-kpi territorios-kpi--hero"')
    expect(markup).toContain('style="color:#1b6464" role="img" aria-label="53 milhões"')
    expect(markup).toContain(
      '<span class="territorios-tag territorios-tag--removal" style="color:#1b6464;background:#e0f1f1;border-color:#2a8f8f">Tirou carbono do ar</span>',
    )
    // The tree cover: the territory's share as a fill on the 0-100 track, the
    // Caatinga's as a marker, each figure in its color; a screen reader reads the caption.
    expect(markup).toContain('<figcaption class="tg-sr">Paraíba: 19% da área com árvores. Caatinga: 27%.</figcaption>')
    expect(markup).toContain('class="tg-cmp-fill" style="width:19.05%;background:#1b6464"')
    expect(markup).toContain('--at:26.78%')
    expect(markup).toContain('Paraíba <b class="tg-cmp-figure" style="color:#1b6464">19</b>%')
    expect(markup).toContain('Caatinga <b class="tg-cmp-figure" style="color:#001d27">27</b>%')
    // The cards per hectare in the anchor green, as drawn, under their question, a heading of the tab.
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="53 toneladas por hectare"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="68 toneladas por hectare"')
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(2)
    expect(markup).toContain('<h4 class="tg-section-title">Quanto da área tem árvores?</h4>')
    expect(markup).toContain('<h4 class="tg-section-title">Quanto carbono em cada hectare com árvores?</h4>')
    expect(markup).toContain('Fonte dos dados: Global Forest Watch (Harris et al., 2021)')
    // The old figure, sentence and bars are not drawn in the frames.
    expect(markup).not.toContain('tg-step-figure')
    expect(markup).not.toContain('Cobrem')
    expect(markup).not.toContain('Parte da área com árvores')
    expect(markup).not.toContain('Território <b')
    expect(markup).not.toContain('não analisada')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('lays out the flux of Campina Grande as Figma 19591:13723 draws it', () => {
    const markup = fluxStep(CAMPINA_GRANDE_FLUX_PAYLOAD, flux(CG_FLUX))
    expectInOrder(markup, [
      'Saldo das áreas com árvores', 'Tirou carbono do ar', '460', 'mil',
      'toneladas de CO₂e. As áreas com árvores tiraram mais carbono do que lançaram.',
      'Quanto da área tem árvores?', 'Campina Grande', '13', '%', 'Caatinga', '27', '%',
      'Quanto carbono em cada hectare com árvores?', 'Toneladas de CO₂e tirados do ar por hectare com árvores.',
      'Campina Grande (PB)', '58', 't/ha', 'Caatinga', '68', 't/ha',
    ])
    expect(markup).toContain('aria-label="460 mil"')
    // "mil toneladas", as pt-BR writes it after "mil" and the Estoque total reads.
    expect(markup).not.toContain('de toneladas de CO₂e')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('tags an emission in its red, and leaves the cards per hectare out where the Caatinga removed', () => {
    const markup = fluxStep(CAMPINA_GRANDE_FLUX_PAYLOAD, flux({ ...CG_FLUX, totalMgCo2e: 120_400 }))
    expectInOrder(markup, [
      'Saldo das áreas com árvores', 'Lançou carbono no ar', '120', 'mil',
      'toneladas de CO₂e. As áreas com árvores lançaram mais carbono do que tiraram.',
      'Quanto da área tem árvores?', 'Campina Grande', '13', '%',
    ])
    expect(markup).toContain(
      '<span class="territorios-tag territorios-tag--emission" style="color:#8f2a20;background:#f8e5e2;border-color:#c0392b">Lançou carbono no ar</span>',
    )
    expect(markup).toContain('style="color:#8f2a20" role="img" aria-label="120 mil"')
    expect(markup).not.toContain('Quanto carbono em cada hectare com árvores?')
    expect(markup).not.toContain('territorios-kpi--large')
  })

  it('says per hectare what an emission put in the air, in its red, where the biome has no figure', () => {
    const markup = fluxStep({ ...CAMPINA_GRANDE, biome: { ...FLUX_BIOME, fluxPerForestHaMg: null } }, flux({ ...CG_FLUX, totalMgCo2e: 120_400 }))
    expectInOrder(markup, [
      'Quanto carbono em cada hectare com árvores?', 'Toneladas de CO₂e lançados no ar por hectare com árvores.',
      'Campina Grande (PB)', '15', 't/ha', 'de CO₂e por hectare com árvores',
    ])
    expect(markup).toContain('style="color:#8f2a20" role="img" aria-label="15 toneladas por hectare"')
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
    expect(markup).not.toContain('tirados do ar')
  })

  it('states an equilibrium in the ink, with no class and no cards per hectare', () => {
    const markup = fluxStep(CAMPINA_GRANDE_FLUX_PAYLOAD, flux({ ...CG_FLUX, totalMgCo2e: 0.4 }))
    expectInOrder(markup, [
      'Saldo das áreas com árvores', '0', 'toneladas de CO₂e. As áreas com árvores tiraram e lançaram no ar a mesma quantidade de carbono.',
      'Quanto da área tem árvores?',
    ])
    expect(markup).toContain('style="color:#001d27" role="img" aria-label="0"')
    expect(markup).not.toContain('territorios-tag')
    expect(markup).not.toContain('Quanto carbono em cada hectare com árvores?')
  })

  it('says no trees were mapped, with no card and no bar, where GFW maps none or has no pixel', () => {
    for (const response of [flux({ ...CG_FLUX, forestAreaHa: 0 }), flux(null)]) {
      const markup = fluxStep(CAMPINA_GRANDE_FLUX_PAYLOAD, response)
      expect(markup).toContain('Não há áreas com árvores mapeadas aqui.')
      expect(markup).not.toContain('territorios-kpi')
      expect(markup).not.toContain('tg-cmp')
      expect(markup).not.toContain('Quanto da área tem árvores?')
      expect(markup).not.toContain('Quanto carbono em cada hectare com árvores?')
      expect(markup).toContain('Fonte dos dados: Global Forest Watch (Harris et al., 2021)')
      expect(markup).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('gives the biome its own bar without a marker and one card per hectare, never the Caatinga against itself', () => {
    const markup = fluxStep({ ...BIOMA, biome: FLUX_BIOME }, flux(PB_FLUX), typeOf('bioma'))
    expectInOrder(markup, [
      'Saldo das áreas com árvores', '53', 'milhões',
      'Quanto da área tem árvores?', 'Caatinga', '19', '%',
      'Quanto carbono em cada hectare com árvores?', 'Caatinga', '53', 't/ha',
    ])
    expect(markup).toContain('<figcaption class="tg-sr">Caatinga: 19% da área com árvores.</figcaption>')
    expect(markup).not.toContain('tg-cmp-marker')
    expect(markup).not.toContain('>27<')
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
    expect(markup).not.toContain('aria-label="68 toneladas por hectare"')
    expect(markup).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('draws the bar without a marker where the biome has no tree cover', () => {
    const markup = fluxStep({ ...CAMPINA_GRANDE, biome: { ...FLUX_BIOME, forestSharePct: null } }, flux(CG_FLUX))
    expect(markup).toContain('<figcaption class="tg-sr">Campina Grande: 13% da área com árvores.</figcaption>')
    expect(markup).not.toContain('tg-cmp-marker')
    expectInOrder(markup, ['Quanto carbono em cada hectare com árvores?', 'Campina Grande (PB)', '58', 'Caatinga', '68'])
  })
})

describe('TerritoryChooser', () => {
  it('ends its column with the way back and "Ver relatório", disabled until a territory is proposed', () => {
    const markup = html(TerritoryChooser, {
      type: typeOf('municipio'), onChoose: noop, onBack: noop, onUnauthorized: noop,
    })
    expect(markup).toContain('Qual município?')
    expect(buttons(markup).slice(-2)).toEqual([
      { text: 'Recorte', disabled: false },
      { text: 'Ver relatório', disabled: true },
    ])
    // The locate button carries the design's pin; the privacy note stays.
    expect(markup).toContain('/images/territorios/icones/localizacao.svg')
    expect(markup).toContain('Sua localização não é enviada nem guardada.')
  })
})

describe('TypeCards', () => {
  it('lays the types out as cards of Figma 19254:37353: photo, name and arrow, the whole card a button', () => {
    const markup = html(TypeCards, { onSelect: noop })
    expect(markup).toContain('<h3 id="territorios-recortes-titulo" class="territorios-recortes-titulo">Escolha o recorte</h3>')
    expect(buttons(markup).map((b) => b.text)).toEqual([
      'Bioma', 'Estado', 'Município', 'Terra Indígena', 'Território Quilombola', 'Assentamento',
    ])
    // <img> tags only: React also hoists a <link rel="preload"> for each image.
    expect(markup.match(/<img src="\/images\/territorios\/[a-z-]+\.webp"/g)).toHaveLength(6)
    expect(markup.match(/<img src="\/images\/territorios\/icones\/avancar\.svg"/g)).toHaveLength(6)
    expect(markup).not.toContain('Explorar')
  })

  it('titles the gallery with the words an editor wrote', () => {
    const copy = { ...territoriosCopyDefaults(), apresentacao: copyFromEntry(TERRITORIOS_COPY.apresentacao, { recortesTitulo: 'Escolha o tipo de território' }) }
    expect(html(TypeCards, { onSelect: noop }, copy)).toContain('>Escolha o tipo de território</h3>')
  })

  // A panel left outside the provider would otherwise show the shipped copy
  // and hide the editors' changes without a trace.
  it('fails loudly outside the provider', () => {
    expect(() => renderToStaticMarkup(createElement(TypeCards, { onSelect: noop }))).toThrow(/StoryScriptProvider/)
  })
})
