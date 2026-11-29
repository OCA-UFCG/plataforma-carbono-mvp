import { describe, expect, it } from 'vitest'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReportActions, { type ReportActionsProps } from '@/components/territorios/ReportActions'
import { StoryScriptProvider } from '@/components/territorios/StoryScriptContext'
import { makeOthersInert, readyNotice, SheetPanel, type InertTarget } from '@/components/territorios/sheets/SheetDialog'
import TabSheet, { type TabSheetProps } from '@/components/territorios/sheets/TabSheet'
import { TERRITORY_TYPES, type TerritoryType } from '@/config/territorios/story'
import { territoriosCopyDefaults } from '@/lib/content/territorios'
import type { BiomeReference, TerritoryPayload, TerritoryTypeId, ThemeResponse } from '@/types/territorios'

const html = <P extends object>(component: ComponentType<P>, props: P) =>
  renderToStaticMarkup(createElement(StoryScriptProvider, { copy: territoriosCopyDefaults() }, createElement(component, props)))

const noop = () => {}
const typeOf = (id: TerritoryTypeId): TerritoryType => TERRITORY_TYPES.find((t) => t.id === id)!

/** The text as read, tags dropped without a break. */
const plainText = (markup: string) => markup.replace(/<[^>]+>/g, '')

/** Asserts the texts appear in this order in the markup's text; each is looked for after the one before it. */
function expectInOrder(markup: string, texts: string[]) {
  const shown = markup.replace(/<[^>]+>/g, '|')
  let at = 0
  for (const t of texts) {
    const found = shown.indexOf(t, at)
    expect(found, `"${t}" after ${JSON.stringify(shown.slice(Math.max(0, at - 40), at))}`).toBeGreaterThanOrEqual(0)
    at = found + t.length
  }
}

const ring = (west: number, south: number, east: number, north: number) =>
  [[west, south], [east, south], [east, north], [west, north], [west, south]]

const NO_BIOME: BiomeReference = {
  stockTotalTc: null, stockDensityTcHa: null, forestSharePct: null, fluxPerForestHaMg: null,
  nativeSharePct: null, nativeSeries: null, fireBurnedSharePct: null, fireRecurrenceSharesPct: null,
  fireAnnualMeanSharePct: null, rainMeanMm: null,
}

/** Paraíba as the frames show it, its outline a box over its extent: 93% inside the biome, 5th of the 9 states. */
const PARAIBA: TerritoryPayload = {
  recorteId: 'estados', recorteName: 'Estados', featureId: 'paraiba', featureName: 'Paraíba',
  areaHa: 5_236_077, biomaAreaHa: 86_262_610, caatingaSharePct: 92.7,
  areaRank: { position: 5, total: 9 }, communities: { indigenous: 3, quilombola: 41, settlement: 312 },
  bbox: [-38.8, -8.3, -34.8, -6], boundary: 'full',
  geometry: { type: 'Polygon', coordinates: [ring(-38.8, -8.3, -34.8, -6)] },
  biome: NO_BIOME,
}

/** Campina Grande, its outline a box over its extent, wholly inside the biome. */
const CAMPINA_GRANDE: TerritoryPayload = {
  ...PARAIBA,
  recorteId: 'municipios', recorteName: 'Municípios', featureId: 'campina-grande', featureName: 'Campina Grande', context: 'PB',
  areaHa: 59_145, caatingaSharePct: 100, areaRank: { position: 446, total: 1095 },
  bbox: [-36.1, -7.5, -35.8, -7.1],
  geometry: { type: 'Polygon', coordinates: [ring(-36.1, -7.5, -35.8, -7.1)] },
}

const BIOMA: TerritoryPayload = {
  ...PARAIBA,
  recorteId: 'bioma', recorteName: 'Bioma', featureId: 'bioma-caatinga', featureName: 'Bioma Caatinga',
  areaHa: 86_262_610, caatingaSharePct: null, areaRank: null,
  bbox: [-45.1, -16.7, -35.1, -2.7],
  geometry: { type: 'Polygon', coordinates: [ring(-45.1, -16.7, -35.1, -2.7)] },
}

const LINK = 'https://beta-carbono-caatinga.oca.ufcg.edu.br/territorios?recorte=estados&feicao=paraiba'

/** An address as the markup escapes it. */
const escaped = (url: string) => url.replaceAll('&', '&amp;')

const SHEET: TabSheetProps = {
  step: 'territorio', territory: PARAIBA, type: typeOf('estado'), load: { kind: 'loading' },
  date: '29/11/2026', link: LINK, expired: false, onRetry: noop,
}

function response(theme: ThemeResponse['theme'], data: ThemeResponse['data']): ThemeResponse {
  return { recorteId: 'estados', featureId: 'paraiba', theme, status: 'available', origin: 'zonal', coarseScaleM: null, data }
}

/** A rain series from 1985 to 2025, its first year the rainiest. */
const RAIN = response('chuva', {
  theme: 'chuva',
  series: Array.from({ length: 41 }, (_, i) => ({ date: `${1985 + i}-01-01`, value: i === 0 ? 1600 : 500 + 10 * i })),
})

/** Native vegetation falling from 69% to 57% over 1985–2025. */
const NATIVE = Array.from({ length: 41 }, (_, i) => ({ year: 1985 + i, sharePct: 69 - (12 * i) / 40 }))
const LAND_USE = response('uso', {
  theme: 'uso', series: NATIVE,
  areas: { '1985': { 3: 69, 15: 31 }, '2025': { 3: 57, 15: 43 } },
})

const FIRE = response('fogo', {
  theme: 'fogo', regionAreaHa: 1000, burnedOnceHa: 95,
  recurrenceHa: { once: 65, twoToFour: 28, fivePlus: 2 },
  annual: Array.from({ length: 39 }, (_, i) => ({ year: 1985 + i, burnedHa: i === 18 ? 13 : 3 })),
})

describe('ReportActions, "Baixar"', () => {
  const ACTIONS: ReportActionsProps = {
    type: typeOf('estado'), onChangeType: noop,
    location: { value: 'Paraíba', onEdit: noop }, shareTitle: 'Paraíba',
    download: { key: 'estados|paraiba', tab: 'chuva', onChoose: noop },
  }

  it('opens a menu from the trigger, closed until asked', () => {
    const markup = html(ReportActions, ACTIONS)
    expect(markup).toMatch(/<button[^>]*aria-haspopup="menu"[^>]*>/)
    const trigger = markup.match(/<button[^>]*aria-haspopup="menu"[^>]*>/)![0]
    expect(trigger).toContain('aria-expanded="false"')
    expect(trigger).toContain('aria-controls="territorios-baixar-menu"')
    expect(trigger).not.toContain('disabled')
    expect(markup).toContain('/images/territorios/icones/seta-baixo.svg')
  })

  it('names the two choices, the open tab\'s and every tab\'s', () => {
    const markup = html(ReportActions, ACTIONS)
    const menu = markup.match(/<div[^>]*role="menu"[^>]*>/)![0]
    expect(menu).toContain('aria-label="O que baixar"')
    expect(menu).toContain('id="territorios-baixar-menu"')
    expect(menu).toContain('hidden=""')
    const items = [...markup.matchAll(/<button[^>]*role="menuitem"[^>]*>(.*?)<\/button>/g)].map((m) => m[1])
    expect(items).toHaveLength(2)
    expectInOrder(items[0], ['Só esta aba', 'Chuva · 1 página'])
    expectInOrder(items[1], ['Todas as abas', '6 páginas A4 em um único arquivo'])
    // Focused by the keys, one at a time, never by Tab.
    expect(markup.match(/role="menuitem"[^>]*tabindex="-1"/g)).toHaveLength(2)
  })

  it('disables the trigger while there is no report to download', () => {
    const markup = html(ReportActions, { ...ACTIONS, location: null, shareTitle: null, download: null })
    expect(markup.match(/<button[^>]*aria-haspopup="menu"[^>]*>/)![0]).toContain('disabled=""')
  })
})

describe('SheetPanel', () => {
  it('is a modal dialog named "Painel em PDF" with its two buttons over the sheets', () => {
    const markup = renderToStaticMarkup(createElement(SheetPanel, { ready: true, onClose: noop }, createElement('p', null, 'folhas')))
    expect(markup).toMatch(/<div[^>]*role="dialog"[^>]*aria-modal="true"[^>]*aria-label="Painel em PDF"/)
    expectInOrder(markup, ['Baixar PDF', 'Fechar', 'folhas'])
  })

  it('keeps "Baixar PDF" disabled until every sheet has settled', () => {
    const markup = renderToStaticMarkup(createElement(SheetPanel, { ready: false, onClose: noop }, null))
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>.*?Baixar PDF/)
    expect(markup).not.toMatch(/<button[^>]*disabled=""[^>]*>Fechar/)
  })
})

describe('SheetDialog', () => {
  const element = (id = ''): InertTarget => ({ id, inert: false })

  it('makes the rest of the body inert while it is open, and gives it back on close', () => {
    const dialog = element()
    const header = element()
    const main = element()
    const restore = makeOthersInert([header, main, dialog], dialog)
    expect([header.inert, main.inert, dialog.inert]).toEqual([true, true, false])
    restore()
    expect([header.inert, main.inert]).toEqual([false, false])
  })

  it('leaves announce()\'s live regions out, so the dialog can still speak', () => {
    const dialog = element()
    const polite = element('announcer-polite')
    const assertive = element('announcer-assertive')
    makeOthersInert([polite, assertive, dialog], dialog)
    expect([polite.inert, assertive.inert]).toEqual([false, false])
  })

  it('leaves an element that was already inert as it was', () => {
    const dialog = element()
    const hidden = { id: '', inert: true }
    makeOthersInert([hidden, dialog], dialog)()
    expect(hidden.inert).toBe(true)
  })

  it('speaks once, when "Baixar PDF" turns enabled', () => {
    expect(readyNotice(false, true)).toBe('Folhas prontas para baixar em PDF.')
    expect(readyNotice(true, true)).toBeNull()
    expect(readyNotice(false, false)).toBeNull()
    expect(readyNotice(true, false)).toBeNull()
  })
})

describe('TabSheet', () => {
  it('heads the Território sheet of Paraíba as the A4 frame does (Figma 19591:15361)', () => {
    const markup = html(TabSheet, SHEET)
    const text = plainText(markup)
    expect(markup).toContain('class="territorios-folha"')
    expect(text).toContain('Caativar')
    expect(text).toContain('Painel do recorte territorial · 29/11/2026')
    expectInOrder(markup, ['Território', 'Paraíba', 'Recorte: ', 'estado', ' · Recorte paraibano dentro da Caatinga'])
    expect(text).toContain('Recorte: estado · Recorte paraibano dentro da Caatinga')
    expectInOrder(markup, ['Território', 'Onde fica e qual é o tamanho?'])
  })

  it('lays the map, its north arrow and its 100 km scale after the cards, the share bar under it', () => {
    const markup = html(TabSheet, SHEET)
    expectInOrder(markup, ['Dentro da Caatinga', '93', 'Área analisada', '52.361', 'N', '100 km', 'Dentro da Caatinga (analisada)', '93%', 'Dentro da Caatinga · analisada'])
    expect(markup).toMatch(/<svg[^>]*class="territorios-folha-mapa-forma"[^>]*>.*<path[^>]*d="M/)
    // A hole cuts the outline whichever way its ring winds.
    expect(markup).toMatch(/<path[^>]*fill-rule="evenodd"/)
  })

  it('closes with "Por que importa?", without the glossary box, and the footer with its source and link', () => {
    const markup = html(TabSheet, SHEET)
    const text = plainText(markup)
    expectInOrder(markup, ['Por que o recorte importa?', 'Os dados de carbono desta plataforma são calculados para o bioma Caatinga. Saber quanto da Paraíba está dentro dele'])
    expect(text).not.toMatch(/Caatinga Interativa|Entender o bioma/)
    expect(markup).not.toContain('<a ')
    expect(text).toContain('Fonte dos dados: IBGE (limites territoriais e limite do bioma)')
    expectInOrder(markup, ['Fonte dos dados:', 'Contorno real.', escaped(LINK)])
  })

  it('says a theme is still loading, with no map yet', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'chuva', link: `${LINK}&etapa=chuva` })
    expect(plainText(markup)).toContain('Carregando os dados')
    expect(markup).not.toContain('territorios-folha-mapa')
  })

  // "Todas as abas" opens five sheets loading at once; the dialog speaks once
  // they have all settled (readyNotice).
  it('keeps a loading sheet out of the live regions', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'chuva', link: `${LINK}&etapa=chuva` })
    expect(markup).toContain('<p class="territorios-estado">Carregando os dados</p>')
    expect(markup).not.toContain('role="status"')
  })

  it('says a theme is unavailable with a retry button, kept off the print', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'fogo', load: { kind: 'failed', rateLimited: true } })
    expect(plainText(markup)).toContain('Muitos acessos no momento. Aguarde e tente novamente.')
    const button = markup.match(/<button[^>]*>Tentar novamente<\/button>/)?.[0]
    expect(button).toBeDefined()
    expect(button).toContain('territorios-no-print')
    expect(button).toContain('aria-label="Tentar novamente: Fogo"')
  })

  it('offers no retry once the session is gone, since it would only fail again', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'fogo', load: { kind: 'failed', rateLimited: false }, expired: true })
    expect(plainText(markup)).toContain('Não foi possível carregar estes dados.')
    expect(markup).not.toContain('<button')
  })

  it('draws the rain chart on its default year, nothing to press or tab to, and no classes (Figma 19591:15430)', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'chuva', load: { kind: 'ready', response: RAIN } })
    const text = plainText(markup)
    expect(markup).not.toContain('tabindex')
    expect(markup).not.toContain('<button')
    expect(text).not.toContain('Como esse ano é classificado?')
    expectInOrder(markup, ['Chuva', '2025 foi um ano seco ou chuvoso aqui?', 'Paraíba em 2025', '100 km', 'Média histórica', 'Como foi a chuva ano a ano?', '1985', 'Ano mais chuvoso'])
    expect(markup).toContain('tg-ybar--selected')
    expect(text).toContain('Contorno real. O mapa com os dados fica no endereço abaixo.')
  })

  it('draws the land use maps of the two years the chart marks, each with its share (Figma 19591:15586)', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'uso', load: { kind: 'ready', response: LAND_USE } })
    expect(markup.match(/class="territorios-folha-mapa-forma"/g)).toHaveLength(2)
    expectInOrder(markup, ['Paraíba em 2025', '1985', '69% vegetação', '2025', '57% vegetação', 'Quanto a vegetação nativa mudou?'])
    expect(markup).not.toContain('tabindex')
  })

  it('keeps the fire table but not the recurrence bar (Figma 19591:15717)', () => {
    const markup = html(TabSheet, { ...SHEET, step: 'fogo', load: { kind: 'ready', response: FIRE } })
    expect(markup).toContain('territorios-tabela')
    expect(markup).not.toContain('tg-levels')
    expectInOrder(markup, ['Como o fogo afetou a Paraíba ao longo do tempo?', '100 km', 'Quantas vezes o fogo atingiu a Paraíba?'])
  })

  it('measures a municipality with 10 km and links its own tab', () => {
    const link = 'https://beta-carbono-caatinga.oca.ufcg.edu.br/territorios?recorte=municipios&feicao=campina-grande&etapa=fogo'
    const markup = html(TabSheet, { ...SHEET, territory: CAMPINA_GRANDE, type: typeOf('municipio'), step: 'territorio', link })
    expect(plainText(markup)).toContain('10 km')
    expect(plainText(markup)).toContain('Recorte: município · Município da Paraíba, inteiro dentro da Caatinga')
    expect(markup).toContain(escaped(link))
  })

  it('heads the biome\'s sheet with the biome and measures it on its own scale', () => {
    const markup = html(TabSheet, { ...SHEET, territory: BIOMA, type: typeOf('bioma') })
    const text = plainText(markup)
    expect(text).toContain('Recorte: bioma · A Caatinga inteira, em nove estados.')
    expect(text).toMatch(/\d+ km/)
    expect(text).not.toContain('Dentro da Caatinga (analisada)')
    expect(text).toContain('Área analisada')
  })
})
