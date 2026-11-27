import { describe, expect, it } from 'vitest'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import MapLegend from '@/components/territorios/MapLegend'
import PanelNav, { TabNav } from '@/components/territorios/PanelNav'
import ReportActions, { type ReportActionsProps } from '@/components/territorios/ReportActions'
import ReportBand from '@/components/territorios/ReportBand'
import ReportTabs from '@/components/territorios/ReportTabs'
import { StoryScriptProvider } from '@/components/territorios/StoryScriptContext'
import StepIcon from '@/components/territorios/StepIcon'
import TerritoryChooser from '@/components/territorios/TerritoryChooser'
import TypeCards from '@/components/territorios/TypeCards'
import ThemeStep from '@/components/territorios/ThemeStep'
import { TERRITORY_TYPES, type TerritoryType } from '@/config/territorios/story'
import { copyFromEntry } from '@/lib/content/site/model'
import { TERRITORIOS_COPY, territoriosCopyDefaults, type TerritoriosCopy } from '@/lib/content/territorios'
import { themeLegend } from '@/lib/territorios/mapStyle'
import type { BiomeReference, TerritoryPayload, TerritoryTypeId, ThemeResponse } from '@/types/territorios'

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
  type: typeOf('municipio'), onChangeType: noop, location: null, shareTitle: null, onDownload: null,
}

describe('ReportActions', () => {
  it('asks for a location and disables both buttons before a territory is chosen', () => {
    const markup = html(ReportActions, ACTIONS)
    expect(markup).toContain('<p class="territorios-selo">Localização: escolher</p>')
    expect(buttons(markup)).toEqual([
      { text: 'Recorte: município. Trocar tipo', disabled: false },
      { text: 'Baixar', disabled: true },
      { text: 'Compartilhar', disabled: true },
    ])
    expect(markup).toContain('/images/territorios/icones/compartilhar-desabilitado.svg')
  })

  it('names the chosen territory and opens the chooser from its badge', () => {
    const markup = html(ReportActions, {
      ...ACTIONS, location: { value: 'Juazeiro (BA)', onEdit: noop }, shareTitle: 'Juazeiro (BA)', onDownload: noop,
    })
    expect(buttons(markup)).toEqual([
      { text: 'Recorte: município. Trocar tipo', disabled: false },
      { text: 'Localização: Juazeiro (BA). Trocar território', disabled: false },
      { text: 'Baixar', disabled: false },
      { text: 'Compartilhar', disabled: false },
    ])
    expect(markup).toContain('/images/territorios/icones/compartilhar.svg')
  })

  it('shows the bioma\'s location as a plain badge', () => {
    const markup = html(ReportActions, {
      ...ACTIONS, type: typeOf('bioma'), location: { value: 'Caatinga', onEdit: null }, shareTitle: 'Caatinga', onDownload: noop,
    })
    expect(markup).toContain('<p class="territorios-selo">Localização: <b>Caatinga</b></p>')
    expect(buttons(markup).map((b) => b.text)).toEqual(['Recorte: bioma. Trocar tipo', 'Baixar', 'Compartilhar'])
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

const CAMPINA_GRANDE: TerritoryPayload = {
  ...JUAZEIRO, featureId: 'campina-grande', featureName: 'Campina Grande', context: 'PB', areaHa: 59_145,
}

/** A rain series from 1985 to 2025, its last year the rainiest. */
const RAIN: ThemeResponse = {
  recorteId: 'municipios', featureId: 'juazeiro', theme: 'chuva', status: 'available', origin: 'zonal', coarseScaleM: null,
  data: { theme: 'chuva', series: Array.from({ length: 41 }, (_, i) => ({ date: `${1985 + i}-01-01`, value: 500 + 10 * i })) },
}

describe('ThemeStep', () => {
  it('titles the territory tab with its name, over its question, the area card and the rank', () => {
    const markup = html(ThemeStep, { ...STEP, step: 'territorio' })
    expect(markup).toContain('<h3 id="etapa-territorio-titulo" class="territorios-etapa-titulo" style="color:#587c22" tabindex="-1">')
    expect(markup).toContain('/images/territorios/icones/territorio.svg')
    expect(markup).toMatch(/Território<\/h3><p class="territorios-etapa-pergunta">Onde fica e qual é o tamanho\?<\/p>/)
    expect(markup).toContain('Quais as principais características do território?')
    expect(markup).toContain('Área do território')
    expect(markup).toContain('>6.720<')
    expect(markup).toContain('Juazeiro é um município localizado na Bahia.')
    expect(markup).toContain('<ul class="territorios-indicadores">')
    expect(markup).toContain('maior entre os 1.210 municípios')
    expect(markup).toContain('Área na Caatinga')
    expect(markup).toMatch(/>100%<\/span><span class="tg-step-figure-unit">do município está na Caatinga</)
    // The Caatinga Interativa box closes this tab too; the ways to the other
    // tabs run under the report (TerritoriosApp), and its glossary button is a link.
    expect(markup).toContain('Por que o recorte importa?')
    expect(buttons(markup)).toEqual([])
  })

  it('waits for its data under the question, with the Caatinga Interativa box and the source already there', () => {
    const markup = html(ThemeStep, { ...STEP, step: 'chuva' })
    expect(markup).toMatch(/Chuva<\/h3><p class="territorios-etapa-pergunta">2025 foi um ano seco ou chuvoso aqui\?<\/p>/)
    expect(markup).toContain('style="color:#2f6f82"')
    expect(markup).toContain('Carregando os dados')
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

  it('keeps the land use answer when the yearly series failed, without its chart', () => {
    // 60% native in 1985 (class 3), 45% in 2025.
    const landUse = (series: { year: number; sharePct: number | null }[] | null): ThemeResponse => ({
      recorteId: 'municipios', featureId: 'juazeiro', theme: 'uso', status: 'available', origin: 'zonal', coarseScaleM: null,
      data: { theme: 'uso', areas: { '1985': { 3: 60, 15: 40 }, '2025': { 3: 45, 15: 55 } }, series },
    })
    const step = (series: { year: number; sharePct: number | null }[] | null) =>
      html(ThemeStep, { ...STEP, step: 'uso', load: { kind: 'ready', response: landUse(series) } })

    const withChart = step([{ year: 1985, sharePct: 60 }, { year: 2025, sharePct: 45 }])
    expect(withChart).toContain('tg-lines')

    const without = step(null)
    expect(without).toContain('>45%<')
    expect(without).toContain('diminuiu 15 pontos percentuais (p.p.)')
    expect(without).not.toContain('tg-lines')
    expect(without).not.toContain('Quanto a vegetação nativa mudou?')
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
