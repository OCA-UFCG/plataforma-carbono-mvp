import { describe, expect, it } from 'vitest'
import { TERRITORY_TYPES, type TerritoryType } from '@/config/territorios/story'
import { listFeicoes } from '@/lib/mapa/recorteRegistry'
import { analysedAreaLabel, bandSubtitle, bandTitle, isPartial, scopeOfPhrase, scopePhrase, territoryNames } from '@/lib/territorios/territoryNames'
import type { BiomeReference, TerritoryPayload, TerritoryTypeId } from '@/types/territorios'

const typeOf = (id: TerritoryTypeId): TerritoryType => TERRITORY_TYPES.find((t) => t.id === id)!

const estado = typeOf('estado')
const municipio = typeOf('municipio')
const terraIndigena = typeOf('terra_indigena')
const quilombola = typeOf('territorio_quilombola')
const assentamento = typeOf('assentamento')
const biomaType = typeOf('bioma')

const NO_BIOME: BiomeReference = {
  stockTotalTc: null, stockDensityTcHa: null, forestSharePct: null, fluxPerForestHaMg: null,
  nativeSharePct: null, nativeSeries: null, fireBurnedSharePct: null, fireRecurrenceSharesPct: null,
  fireAnnualMeanSharePct: null, rainMeanMm: null,
}

function payload(over: Partial<TerritoryPayload>): TerritoryPayload {
  return {
    recorteId: 'estados', recorteName: 'Estados',
    featureId: 'paraiba', featureName: 'Paraíba',
    areaHa: 5_236_077, biomaAreaHa: 86_262_610, caatingaSharePct: 92.7,
    bbox: [-38.77, -8.3, -35.07, -6.03], boundary: 'full',
    geometry: { type: 'Polygon', coordinates: [] },
    biome: NO_BIOME,
    areaRank: { position: 5, total: 9 },
    communities: null,
    ...over,
  }
}

const paraiba = payload({})
const pernambuco = payload({ featureId: 'pernambuco', featureName: 'Pernambuco', caatingaSharePct: 84.2 })
const ceara = payload({ featureId: 'ceara', featureName: 'Ceará', caatingaSharePct: 100 })
const campinaGrande = payload({
  recorteId: 'municipios', recorteName: 'Municípios',
  featureId: 'campina-grande', featureName: 'Campina Grande', context: 'PB',
  areaHa: 59_145, caatingaSharePct: 100, areaRank: { position: 446, total: 1095 },
})
const bioma = payload({
  recorteId: 'bioma', recorteName: 'Bioma Caatinga',
  featureId: 'bioma-caatinga', featureName: 'Bioma Caatinga',
  areaHa: 86_262_610, caatingaSharePct: null, areaRank: null, boundary: 'simplified',
})
const pankararu = payload({
  recorteId: 'terras_indigenas', recorteName: 'Terras Indígenas',
  featureId: 'pankararu', featureName: 'Pankararu', context: 'PE', caatingaSharePct: null, areaRank: null,
})

describe('territoryNames', () => {
  it('names a state with its article', () => {
    expect(territoryNames(paraiba, estado)).toEqual({ name: 'Paraíba', title: 'Paraíba', the: 'a Paraíba', of: 'da Paraíba' })
    expect(territoryNames(pernambuco, estado).of).toBe('de Pernambuco')
    expect(territoryNames(ceara, estado).the).toBe('o Ceará')
  })

  it('names a municipality without an article and titles it with its state', () => {
    expect(territoryNames(campinaGrande, municipio)).toEqual({ name: 'Campina Grande', title: 'Campina Grande (PB)', the: 'Campina Grande', of: 'de Campina Grande' })
  })

  it('names the biome as the Caatinga', () => {
    expect(territoryNames(bioma, biomaType)).toEqual({ name: 'Caatinga', title: 'Caatinga', the: 'a Caatinga', of: 'da Caatinga' })
  })

  it('drops the prefix of a settlement, as the rest of the story does', () => {
    const pa = payload({ recorteId: 'assentamentos', featureName: 'PA SERRA DO MONTE', context: 'PB' })
    expect(territoryNames(pa, assentamento)).toEqual({ name: 'Serra do Monte', title: 'Serra do Monte (PB)', the: 'Serra do Monte', of: 'de Serra do Monte' })
  })

  it('knows the article of every state the Caatinga spans', () => {
    // The state names as the recorte file writes them, through the name table
    // alone; an unknown one would read "de Bahia".
    const unknown = listFeicoes('estados')
      .map((f) => territoryNames(payload({ featureName: f.name }), estado))
      .filter((names) => names.of === `de ${names.name}` && !['Alagoas', 'Minas Gerais', 'Pernambuco', 'Sergipe'].includes(names.name))
    expect(unknown).toEqual([])
  })
})

describe('isPartial and scopePhrase', () => {
  it('tells a partial territory from a whole one', () => {
    expect(isPartial({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe(true)
    expect(scopePhrase({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe('na parte analisada')
    expect(isPartial({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe(false)
    expect(scopePhrase({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe('no município')
    expect(isPartial({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe(false) // kept whole
    expect(scopePhrase({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe('no município')
  })

  it('names the whole territory by its type', () => {
    expect(scopePhrase(ceara, estado)).toBe('no estado')
    expect(scopePhrase({ ...pankararu, caatingaSharePct: 100 }, terraIndigena)).toBe('na terra indígena')
    expect(scopePhrase({ ...pankararu, caatingaSharePct: 100 }, quilombola)).toBe('no território quilombola')
    expect(scopePhrase({ ...pankararu, caatingaSharePct: 100 }, assentamento)).toBe('no assentamento')
    expect(scopePhrase(bioma, biomaType)).toBe('no bioma')
    expect(isPartial(bioma, biomaType)).toBe(false)
  })

  it('says the same after "de", as the stock tick on the map reads it (Figma 19591:12689, 19591:13583)', () => {
    expect(scopeOfPhrase({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe('da parte analisada')
    expect(scopeOfPhrase({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe('do município')
    expect(scopeOfPhrase({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe('do município')
    expect(scopeOfPhrase({ ...pankararu, caatingaSharePct: 100 }, terraIndigena)).toBe('da terra indígena')
    expect(scopeOfPhrase(bioma, biomaType)).toBe('do bioma')
  })

  it('takes a territory without a share for a whole one', () => {
    expect(isPartial(pankararu, terraIndigena)).toBe(false)
  })

  it('takes a share that prints as 100% for a whole territory', () => {
    expect(isPartial({ ...pankararu, caatingaSharePct: 99.7 }, quilombola)).toBe(false)
    expect(isPartial({ ...pankararu, caatingaSharePct: 99.4 }, quilombola)).toBe(true)
  })
})

describe('bandTitle', () => {
  it('titles the band as it always has, the bioma by its own feature name', () => {
    // The redesign does not draw the bioma, so its band keeps "Bioma Caatinga"
    // where territoryNames() says "Caatinga".
    expect(bandTitle(bioma, biomaType)).toBe('Bioma Caatinga')
    expect(bandTitle(campinaGrande, municipio)).toBe('Campina Grande (PB)')
    expect(bandTitle({ ...paraiba, context: 'PB' }, estado)).toBe('Paraíba')
  })
})

describe('bandSubtitle', () => {
  it('subtitles the band', () => {
    expect(bandSubtitle({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe('Recorte paraibano dentro da Caatinga')
    expect(bandSubtitle({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe('Município da Paraíba, inteiro dentro da Caatinga')
    expect(bandSubtitle({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe('Município da Paraíba, 60% dentro da Caatinga')
    expect(bandSubtitle(bioma, biomaType)).toBe('A Caatinga inteira, em nove estados.')
  })

  it('gives the other types their unit in sentence case, feminine where it is', () => {
    expect(bandSubtitle({ ...pankararu, caatingaSharePct: 100 }, terraIndigena)).toBe('Terra indígena de Pernambuco, inteira dentro da Caatinga')
    expect(bandSubtitle({ ...pankararu, caatingaSharePct: 97 }, quilombola)).toBe('Território quilombola de Pernambuco, 97% dentro da Caatinga')
    expect(bandSubtitle({ ...pankararu, context: 'SE/BA', caatingaSharePct: 100 }, assentamento))
      .toBe('Assentamento de Sergipe e da Bahia, inteiro dentro da Caatinga')
  })

  it('says only the unit and the state when the share is unknown', () => {
    expect(bandSubtitle(pankararu, terraIndigena)).toBe('Terra indígena de Pernambuco')
  })

  it('calls a share that prints as 100% whole', () => {
    expect(bandSubtitle({ ...campinaGrande, caatingaSharePct: 99.7 }, municipio)).toBe('Município da Paraíba, inteiro dentro da Caatinga')
  })

  it('gives every state the Caatinga spans its demonym', () => {
    for (const f of listFeicoes('estados')) {
      expect(bandSubtitle(payload({ featureName: f.name }), estado), f.name).toMatch(/^Recorte [a-z]+ dentro da Caatinga$/)
    }
  })
})

// The Território tab's map legend and the A4 sheets' (Figma 19591:12020, 19591:15361).
describe('analysedAreaLabel', () => {
  it('names the fill "Dentro da Caatinga (analisada)" where every figure was measured inside the biome', () => {
    expect(analysedAreaLabel(paraiba, estado)).toBe('Dentro da Caatinga (analisada)')
    expect(analysedAreaLabel(campinaGrande, municipio)).toBe('Dentro da Caatinga (analisada)')
  })

  it('names it "Área analisada" on the biome and on a municipality crossing its edge, measured whole', () => {
    expect(analysedAreaLabel(bioma, biomaType)).toBe('Área analisada')
    expect(analysedAreaLabel({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe('Área analisada')
  })
})
