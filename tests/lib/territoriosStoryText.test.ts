import { describe, expect, it } from 'vitest'
import precomputedJson from '@/config/territorios/precomputed.json'
import { TERRITORY_TYPES, type TerritoryType } from '@/config/territorios/story'
import { SHIPPED_STORY_SCRIPT, storyScript } from '@/config/territorios/storyScript'
import { territoriosCopyDefaults } from '@/lib/content/territorios'
import {
  fireCards,
  fluxCards,
  landUseCards,
  rainCards,
  rainLegendMarker,
  stepAnswer,
  stockCards,
  stockLegendMarker,
  territoryIndicators,
} from '@/lib/territorios/storyText'
import type {
  BiomeReference,
  NativeShareYear,
  PrecomputedFile,
  StepAnswer,
  StepId,
  TerritoryPayload,
  TerritoryTypeId,
  ThemeData,
  ThemeId,
  ThemeResponse,
} from '@/types/territorios'

function typeOf(id: TerritoryTypeId): TerritoryType {
  return TERRITORY_TYPES.find((t) => t.id === id)!
}

const municipio = typeOf('municipio')
const assentamento = typeOf('assentamento')
const bioma = typeOf('bioma')

/** One share a year from 1985, as the API's land use series. */
const yearly = (values: number[]): NativeShareYear[] => values.map((sharePct, i) => ({ year: 1985 + i, sharePct }))

// Over answers of the real API
// (2026-09-27; fire on 2026-10-05; the land use series on 2026-11-22) for
// Campina Grande and the PA Serra do Monte, and the biome reference of
// config/territorios/precomputed.json.

const BIOME: BiomeReference = {
  stockTotalTc:      4_160_240_473.1142607,
  stockDensityTcHa:  55.098642014364884,
  forestSharePct:    26.777871129590096,
  fluxPerForestHaMg: -68.1317101317378,
  nativeSharePct:    { '1985': 74.06124587380222, '2025': 62.59887178552211 },
  nativeSeries:      yearly([
    74.06, 74.07, 73.89, 73.4, 72.8, 72.17, 71.64, 71.12, 70.62, 70.11,
    69.79, 69.57, 69.45, 69.12, 69.14, 69.06, 68.81, 68.63, 68.39, 68.09,
    68.01, 67.93, 67.84, 67.66, 67.52, 67.35, 67.12, 66.72, 66.44, 66.32,
    66.13, 66.08, 66.06, 66.03, 65.92, 65.74, 65.38, 64.75, 63.97, 63.39,
    62.6,
  ]),
  fireBurnedSharePct: 12.037964993028348,
  fireRecurrenceSharesPct: {
    never: 87.96203500697166, once: 7.3746054989168215, twoToFour: 4.113356427102522, fivePlus: 0.5500030670090056,
  },
  fireAnnualMeanSharePct: 0.558980579062026,
  rainMeanMm: 701.2012922878521,
}

function payload(over: Partial<TerritoryPayload>): TerritoryPayload {
  return {
    recorteId: 'municipios', recorteName: 'Municípios',
    featureId: 'campina-grande', featureName: 'Campina Grande', context: 'PB',
    areaHa: 59_552.72506798451, biomaAreaHa: 86_617_415.51410055, caatingaSharePct: 100,
    bbox: [-36.12386, -7.38712, -35.70432, -7.15422], boundary: 'full',
    geometry: { type: 'Polygon', coordinates: [] },
    biome: BIOME,
    areaRank: null,
    communities: null,
    ...over,
  }
}

const CG = payload({})
const PA = payload({
  recorteId: 'assentamentos', recorteName: 'Assentamentos (INCRA)',
  featureId: 'pa-serra-do-monte', featureName: 'PA SERRA DO MONTE',
  areaHa: 5_205.1146084090715, bbox: [-36.23956, -7.44505, -36.14285, -7.34928],
})

function answer(data: ThemeData | null, over: Partial<ThemeResponse> = {}): ThemeResponse {
  return {
    recorteId: 'municipios', featureId: 'campina-grande', theme: (data?.theme ?? 'estoque') as ThemeId,
    status: data ? 'available' : 'no_pixels', origin: 'zonal', coarseScaleM: null, data,
    ...over,
  }
}

function annual(values: number[]): { date: string; value: number }[] {
  return values.map((value, i) => ({ date: `${1985 + i}-01-01`, value }))
}

const pool = (band: string, label: string, tc: number) => ({ band, label, tc })

function burned(values: number[]): { year: number; burnedHa: number }[] {
  return values.map((burnedHa, i) => ({ year: 1985 + i, burnedHa }))
}

const CG_ANSWERS: Record<ThemeId, ThemeResponse> = {
  estoque: answer({
    theme: 'estoque',
    report: {
      totalTc: 2_727_845.341836988, areaHa: 59_297.56568703722, unit: 't C',
      pools: [
        pool('b2', 'Biomassa acima do solo', 743_682.8), pool('b3', 'Biomassa abaixo do solo', 385_909.5),
        pool('b4', 'Madeira morta', 94_573.1), pool('b5', 'Serrapilheira', 107_254.5),
        pool('b6', 'Carbono orgânico do solo', 1_396_425.5),
      ],
      classes: [
        { codigo: 1, sigla: 'Ta', tc: 2_246_783.8, areaHa: 53_915.7, porPool: {} },
        { codigo: 2, sigla: 'TN', tc: 481_061.6, areaHa: 5_381.9, porPool: {} },
      ],
    },
  }),
  fluxo: answer({ theme: 'fluxo', totalMgCo2e: -461_632.3371852833, forestAreaHa: 7_967.418417275371, regionAreaHa: 59_298.673741115104 }),
  uso: answer({
    theme: 'uso',
    areas: {
      '1985': { '3': 13_230_717, '4': 188_116_664, '15': 279_030_140, '21': 79_532_028, '24': 26_657_392, '25': 172_967, '29': 12_410, '33': 4_251_782, '41': 443_509 },
      '2025': { '3': 5_576_055, '4': 185_165_284, '15': 312_180_668, '21': 18_043_929, '24': 67_673_255, '25': 135_386, '33': 2_673_031 },
    },
    series: yearly([
      34.04, 34.32, 34.33, 32.65, 29.44, 28.42, 28.03, 27.08, 26.43, 26.47,
      26.03, 25.1, 24.54, 24.26, 24.36, 25.8, 28.71, 29.54, 30.36, 31.26,
      31.84, 32.19, 32.34, 32.27, 31.38, 32.07, 32.54, 32.62, 32.51, 32.74,
      32.94, 33.24, 33.42, 33.46, 33.22, 33.03, 32.62, 31.87, 32.08, 31.81,
      32.25,
    ]),
  }),
  fogo: answer({
    theme: 'fogo',
    regionAreaHa: 59_298.68, burnedOnceHa: 1_863.17,
    recurrenceHa: { once: 1_455.74, twoToFour: 357.68, fivePlus: 49.75 },
    annual: burned([
      20, 3, 85, 64, 16, 50, 166, 9, 60, 49, 70, 162, 47, 27, 330, 97, 174, 51, 31, 232,
      136, 47, 11, 307, 135, 20, 7, 57, 9, 4, 16, 15, 11, 5, 0, 6, 22, 78, 48,
    ]),
  }),
  chuva: answer({
    theme: 'chuva',
    series: annual([
      883.8, 731, 493.4, 686.5, 618.7, 383.9, 479.5, 492.9, 258.9, 533.9, 443.9, 510.1, 506, 275.6, 459.6,
      837.3, 532.6, 594.5, 498.3, 807.8, 553.6, 502.7, 578.8, 689.7, 699.4, 584.7, 912.5, 433.1, 611.4, 609.6,
      499.2, 496.6, 433.8, 582.8, 568.7, 666.7, 379.6, 793.8, 610.5, 750.8, 512.1,
    ]),
  }),
}

const PA_ANSWERS: Record<ThemeId, ThemeResponse> = {
  estoque: answer({
    theme: 'estoque',
    report: {
      totalTc: 211_418.820753668, areaHa: 5_182.476285727353, unit: 't C',
      pools: [pool('b6', 'Carbono orgânico do solo', 116_631.3)],
      classes: [{ codigo: 1, sigla: 'Ta', tc: 211_418.8, areaHa: 5_182.5, porPool: {} }],
    },
  }),
  fluxo: answer({ theme: 'fluxo', totalMgCo2e: -131_072.58480486023, forestAreaHa: 1_558.633653113158, regionAreaHa: 5_182.865149445729 }),
  uso: answer({
    theme: 'uso',
    areas: {
      '1985': { '4': 45_675_123, '15': 2_494_462, '21': 2_763_393, '33': 417_659 },
      '2025': { '4': 43_361_545, '15': 7_545_346, '21': 363_052, '33': 80_693 },
    },
    series: yearly([
      88.95, 91.5, 94.1, 95.64, 96.55, 96.78, 97.15, 97.12, 97.1, 97.08,
      96.84, 96.44, 96.39, 96.39, 96.22, 96.69, 96.79, 96.26, 95.98, 95.02,
      91.29, 89.53, 88.59, 88.02, 87.8, 87.82, 87.92, 88.92, 89.0, 88.6,
      87.95, 87.37, 86.34, 85.3, 84.9, 84.67, 84.49, 84.1, 84.09, 84.09,
      84.44,
    ]),
  }),
  fogo: answer({
    theme: 'fogo',
    regionAreaHa: 5_182.86, burnedOnceHa: 90.76,
    recurrenceHa: { once: 73.33, twoToFour: 17.43, fivePlus: 0 },
    annual: burned([
      0, 0, 0, 0, 0, 0.52, 2.13, 0, 0, 0, 18.93, 16.75, 0, 2.13, 29.14, 0, 6.74, 0, 0, 12.24,
      1.42, 4.17, 0, 9.22, 2.84, 0.02, 0, 0, 0, 0, 1.77, 1.42, 0, 0, 0, 0, 0, 0, 0,
    ]),
  }),
  chuva: answer({
    theme: 'chuva',
    series: annual([
      631.4, 506.5, 283.1, 480, 468.3, 216.6, 295.8, 300.9, 131.6, 345.4, 288.7, 351.5, 343.3, 144.5, 320.5,
      539.1, 393.5, 440.5, 315.4, 561.6, 414.9, 366.6, 404.5, 532.3, 516.3, 409.7, 615.4, 272.3, 357.4, 369.8,
      320.2, 329.4, 280.4, 408.6, 384.3, 491.3, 224.9, 499, 379.9, 532, 299.5,
    ]),
  }),
}

/** A fire answer where nothing burned from 1985 to 2023. */
const NOTHING_BURNED = answer({
  theme: 'fogo', regionAreaHa: 13, burnedOnceHa: 0,
  recurrenceHa: { once: 0, twoToFour: 0, fivePlus: 0 },
  annual: burned(Array.from({ length: 39 }, () => 0)),
})

const STEPS = ['estoque', 'fluxo', 'uso', 'fogo', 'chuva'] as const
type Step = typeof STEPS[number]

const answers: StepAnswer[] = []

function step(s: Step, territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse): StepAnswer {
  const out = stepAnswer(s, { territory, type, response, script: SHIPPED_STORY_SCRIPT })
  answers.push(out)
  return out
}

function story(territory: TerritoryPayload, type: TerritoryType, responses: Partial<Record<ThemeId, ThemeResponse>>) {
  return Object.fromEntries(STEPS.map((s) => [s, step(s, territory, type, responses[s])]))
}

const words = (text: string) => text.split(/\s+/).filter(Boolean).length

describe('stepAnswer', () => {
  it('tells the story of Campina Grande', () => {
    expect(story(CG, municipio, CG_ANSWERS)).toEqual({
      // The figures are the tab's cards (stockCards below).
      estoque: {
        question: 'Quanto carbono haveria na vegetação e no solo se a área mantivesse sua cobertura natural?',
        headline: null,
        sentence: '',
      },
      // The figures are the tab's cards (fluxCards below).
      fluxo: { question: 'As áreas com árvores tiraram ou lançaram carbono do ar?', headline: null, sentence: '' },
      // The figures are the tab's cards (landUseCards below).
      uso: { question: 'Como estava a cobertura vegetal nativa?', headline: null, sentence: '' },
      // The figures are the tab's cards (fireCards below).
      fogo: { question: 'Como o fogo afetou Campina Grande ao longo do tempo?', headline: null, sentence: '' },
      // The figures are the tab's cards (rainCards below).
      chuva: { question: '2025 foi um ano seco ou chuvoso aqui?', headline: null, sentence: '' },
    })
  })

  it('tells the story of a settlement', () => {
    const out = story(PA, assentamento, PA_ANSWERS)
    expect(Object.fromEntries(STEPS.map((s) => [s, out[s].sentence]))).toEqual({
      estoque:    '',
      fluxo:      '',
      uso:        '',
      fogo:       '',
      chuva:      '',
    })
    expect(out.fogo.headline).toBeNull()
  })

  it('never compares the Caatinga with itself', () => {
    const themes = (precomputedJson as unknown as PrecomputedFile).entries['bioma|bioma-caatinga'].themes
    const responses = Object.fromEntries(Object.entries(themes).map(([id, e]) => [id, answer(e!.data, { coarseScaleM: e!.coarseScaleM })]))
    const caatingaItself = payload({
      recorteId: 'bioma', recorteName: 'Bioma Caatinga', featureId: 'bioma-caatinga', featureName: 'Bioma Caatinga',
      context: undefined, areaHa: 86_617_415.51410055, bbox: [-45.07658, -16.71049, -35.07258, -2.74849], boundary: 'simplified',
    })
    const out = story(caatingaItself, bioma, responses)

    expect(Object.fromEntries(STEPS.map((s) => [s, out[s].sentence]))).toEqual({
      estoque:    '',
      fluxo:      '',
      uso:        '',
      fogo:       '',
      chuva:      '',
    })
    expect(out.fluxo.headline).toBeNull()
    expect(out.fogo.headline).toBeNull()
  })

  it('says "sem dado" for each theme with nothing over the territory, never a zero', () => {
    const sentences = (['estoque', 'fluxo', 'uso', 'fogo', 'chuva'] as const).map((theme) => {
      const out = step(theme, CG, municipio, answer(null, { theme }))
      expect(out.headline).toBeNull()
      return out.sentence
    })
    expect(sentences).toEqual([
      'Sem dado de carbono para esta área.',
      'Não há áreas com árvores mapeadas aqui.',
      'Sem dado de uso da terra aqui.',
      'Sem dado de fogo aqui.',
      'Sem dado de chuva aqui.',
    ])
  })

  it('leaves the answer empty while a theme loads or after it fails', () => {
    expect(step('estoque', CG, municipio)).toEqual({
      question: 'Quanto carbono haveria na vegetação e no solo se a área mantivesse sua cobertura natural?', headline: null, sentence: '',
    })
    expect(step('chuva', CG, municipio, answer(null, { theme: 'chuva', status: 'unavailable', origin: null })).sentence).toBe('')
  })

  it('says "sem dado" where the inventory has no pixel', () => {
    expect(step('estoque', CG, municipio, answer(null, { theme: 'estoque' })))
      .toMatchObject({ headline: null, sentence: 'Sem dado de carbono para esta área.' })
    // An answer without stock, never a zero.
    const empty = answer({ theme: 'estoque', report: { totalTc: 0, areaHa: 0, unit: 't C', pools: [], classes: [] } })
    expect(step('estoque', CG, municipio, empty)).toMatchObject({ headline: null, sentence: 'Sem dado de carbono para esta área.' })
  })

  it('says nothing burned, under the cards, without a figure or a comparison', () => {
    expect(step('fogo', PA, assentamento, NOTHING_BURNED)).toMatchObject({
      headline: null,
      sentence: 'Nenhuma área queimada registrada de 1985 a 2023.',
    })
  })

  it('leaves the flux to its cards wherever trees were mapped, whichever way it went, and says where none were', () => {
    for (const totalMgCo2e of [0.4, 1_230, -1_230]) {
      expect(step('fluxo', CG, municipio, answer({ theme: 'fluxo', totalMgCo2e, forestAreaHa: 100, regionAreaHa: 2_000 })))
        .toEqual({ question: 'As áreas com árvores tiraram ou lançaram carbono do ar?', headline: null, sentence: '' })
    }
    expect(step('fluxo', CG, municipio, answer({ theme: 'fluxo', totalMgCo2e: -1_230, forestAreaHa: 0, regionAreaHa: 2_000 })))
      .toMatchObject({ headline: null, sentence: 'Não há áreas com árvores mapeadas aqui.' })
  })

  it('says 2025 has no rain data, in place of that year\'s cards', () => {
    expect(step('chuva', CG, municipio, CG_RAIN_WITHOUT_2025)).toMatchObject({ headline: null, sentence: 'Sem dado de 2025 aqui.' })
  })
  it('reads its words from the script it is given', () => {
    const shipped = SHIPPED_STORY_SCRIPT
    const question = (s: StepId, names: { of: string }) => (s === 'estoque' ? `Quanto carbono há ${names.of}?` : '')
    expect(stepAnswer('estoque', { territory: CG, type: municipio, script: { ...shipped, question } }).question)
      .toBe('Quanto carbono há de Campina Grande?')

    // An answer edited in Contentful, with its placeholder, reaches the sentence.
    const copy = territoriosCopyDefaults()
    const edited = storyScript({ ...copy, fogo: { ...copy.fogo, respostaNenhum: 'Sem fogo de {anoInicial} a {anoFinal}.' } })
    expect(stepAnswer('fogo', { territory: PA, type: assentamento, response: NOTHING_BURNED, script: edited }).sentence)
      .toBe('Sem fogo de 1985 a 2023.')
  })
})

const CG_RAIN_SERIES = CG_ANSWERS.chuva.data!.theme === 'chuva' ? CG_ANSWERS.chuva.data!.series : []
const CG_RAIN_WITHOUT_2025 = answer({
  theme: 'chuva', series: CG_RAIN_SERIES.map((p) => (p.date.startsWith('2025') ? { ...p, value: null } : p)),
})

describe('rainCards', () => {
  const cards = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    rainCards({ territory, type, response, script: SHIPPED_STORY_SCRIPT })

  it('gives Campina Grande its year, its mean beside the Caatinga\'s and the year\'s rank (Figma 19591:13013)', () => {
    expect(cards(CG, municipio, CG_ANSWERS.chuva)).toEqual({
      year: {
        label: 'Campina Grande em 2025', kind: 'normal', tag: 'Ano normal', value: '512', unit: 'mm',
        caption: 'de chuva em 2025, 11% abaixo da média histórica de Campina Grande',
      },
      stats: [
        { key: 'mean', label: 'Média histórica', value: '573', unit: 'mm', caption: 'chuva média por ano de Campina Grande dentro da Caatinga, de 1985 a 2025' },
        { key: 'biome', label: 'Média histórica da Caatinga', value: '701', unit: 'mm', caption: 'a média daqui é menor que a do bioma' },
        { key: 'rank', label: 'Posição de 2025', value: '18º', caption: 'mais seco entre os 41 anos medidos' },
      ],
    })
  })

  it('reads a rainy year from the rainy end, and a mean above the Caatinga\'s', () => {
    const wet = answer({ theme: 'chuva', series: annual([...Array.from({ length: 40 }, (_, i) => 700 + 5 * i), 1_200]) })
    const out = cards(CG, municipio, wet)!
    expect(out.year).toMatchObject({ kind: 'chuvoso', tag: 'Ano chuvoso', value: '1.200' })
    expect(out.year!.caption).toMatch(/^de chuva em 2025, \d+% acima da média histórica de Campina Grande$/)
    expect(out.stats.map((c) => c.caption)).toEqual([
      'chuva média por ano de Campina Grande dentro da Caatinga, de 1985 a 2025',
      'a média daqui é maior que a do bioma',
      'mais chuvoso entre os 41 anos medidos',
    ])
    expect(out.stats[2].value).toBe('1º')
  })

  it('leaves out the year\'s card and its rank when 2025 has no data, the means over the years measured', () => {
    const out = cards(CG, municipio, CG_RAIN_WITHOUT_2025)!
    expect(out.year).toBeNull()
    expect(out.stats.map((c) => c.key)).toEqual(['mean', 'biome'])
    expect(out.stats[0].caption).toBe('chuva média por ano de Campina Grande dentro da Caatinga, de 1985 a 2024')
  })

  it('never compares the Caatinga with itself', () => {
    const out = cards(payload({ recorteId: 'bioma', featureName: 'Bioma Caatinga', context: undefined }), bioma, CG_ANSWERS.chuva)!
    expect(out.year!.label).toBe('Caatinga em 2025')
    expect(out.stats.map((c) => c.key)).toEqual(['mean', 'rank'])
    expect(out.stats[0].caption).toBe('chuva média por ano da Caatinga, de 1985 a 2025')
  })

  it('leaves out the Caatinga card when the biome has no rain mean', () => {
    const out = cards(payload({ biome: { ...BIOME, rainMeanMm: null } }), municipio, CG_ANSWERS.chuva)!
    expect(out.stats.map((c) => c.key)).toEqual(['mean', 'rank'])
  })

  it('has no cards without a rain series, nor while the theme loads', () => {
    expect(cards(CG, municipio, answer(null, { theme: 'chuva' }))).toBeNull()
    expect(cards(CG, municipio, answer(null, { theme: 'chuva', status: 'unavailable', origin: null }))).toBeNull()
    expect(cards(CG, municipio)).toBeNull()
  })
})

describe('landUseCards', () => {
  const cards = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    landUseCards({ territory, type, response, script: SHIPPED_STORY_SCRIPT })

  it('gives Campina Grande its native vegetation beside the Caatinga\'s (Figma 19591:13217)', () => {
    expect(cards(CG, municipio, CG_ANSWERS.uso)).toEqual([
      { key: 'here', label: 'Campina Grande em 2025', value: '32', unit: '%', caption: 'de Campina Grande com vegetação nativa' },
      { key: 'biome', label: 'Caatinga em 2025', value: '63', unit: '%', caption: 'do bioma com vegetação nativa' },
    ])
  })

  it('keeps both cards without the yearly series', () => {
    const data = CG_ANSWERS.uso.data!
    const noSeries = answer({ ...data, theme: 'uso', series: null } as ThemeData)
    expect(cards(CG, municipio, noSeries)!.map((c) => c.value)).toEqual(['32', '63'])
  })

  it('gives the biome one card of its own, and a territory without the biome\'s share its own alone', () => {
    const caatinga = payload({ recorteId: 'bioma', featureName: 'Bioma Caatinga', context: undefined })
    expect(cards(caatinga, bioma, CG_ANSWERS.uso)).toEqual([
      { key: 'here', label: 'Caatinga em 2025', value: '32', unit: '%', caption: 'da Caatinga com vegetação nativa' },
    ])
    expect(cards(payload({ biome: { ...BIOME, nativeSharePct: null } }), municipio, CG_ANSWERS.uso)!.map((c) => c.key)).toEqual(['here'])
  })

  it('prints a share under 0,1% as "< 0,1"', () => {
    const scarce = answer({ theme: 'uso', areas: { '1985': { '3': 1, '15': 999 }, '2025': { '3': 1, '15': 9_999 } }, series: null })
    expect(cards(CG, municipio, scarce)![0].value).toBe('< 0,1')
  })

  it('has no cards without both years, nor while the theme loads', () => {
    expect(cards(CG, municipio, answer(null, { theme: 'uso' }))).toBeNull()
    expect(cards(CG, municipio, answer({ theme: 'uso', areas: { '1985': {}, '2025': { '3': 1 } }, series: null }))).toBeNull()
    expect(cards(CG, municipio)).toBeNull()
  })
})

describe('fireCards', () => {
  const cards = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    fireCards({ territory, type, response, script: SHIPPED_STORY_SCRIPT })

  it('gives Campina Grande its burned share beside the Caatinga\'s (Figma 19591:13358)', () => {
    expect(cards(CG, municipio, CG_ANSWERS.fogo)).toEqual([
      { key: 'here', label: 'Campina Grande', value: '3,1', unit: '%', caption: 'da área queimou ao menos uma vez entre 1985 e 2023' },
      { key: 'biome', label: 'Caatinga', value: '12', unit: '%', caption: 'da área queimou ao menos uma vez no mesmo período' },
    ])
  })

  it('gives the biome one card of its own, and a territory without the biome\'s share its own alone', () => {
    const caatinga = payload({ recorteId: 'bioma', featureName: 'Bioma Caatinga', context: undefined })
    expect(cards(caatinga, bioma, CG_ANSWERS.fogo)).toEqual([
      { key: 'here', label: 'Caatinga', value: '3,1', unit: '%', caption: 'da área queimou ao menos uma vez entre 1985 e 2023' },
    ])
    expect(cards(payload({ biome: { ...BIOME, fireBurnedSharePct: null } }), municipio, CG_ANSWERS.fogo)!.map((c) => c.key)).toEqual(['here'])
  })

  it('prints a share under 0,1% as "< 0,1"', () => {
    const scarce = answer({
      theme: 'fogo', regionAreaHa: 100_000, burnedOnceHa: 50,
      recurrenceHa: { once: 50, twoToFour: 0, fivePlus: 0 },
      annual: burned([50, ...Array.from({ length: 38 }, () => 0)]),
    })
    expect(cards(CG, municipio, scarce)![0].value).toBe('< 0,1')
  })

  it('keeps both cards where nothing burned, the territory at 0%', () => {
    expect(cards(PA, assentamento, NOTHING_BURNED)!.map((c) => [c.key, c.value])).toEqual([['here', '0'], ['biome', '12']])
  })

  it('has no cards without data, nor while the theme loads', () => {
    expect(cards(CG, municipio, answer(null, { theme: 'fogo' }))).toBeNull()
    expect(cards(CG, municipio)).toBeNull()
  })
})

describe('stockCards', () => {
  const cards = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    stockCards({ territory, type, response, script: SHIPPED_STORY_SCRIPT })
  const stock = (totalTc: number, areaHa = 1_000) => answer({ theme: 'estoque', report: { totalTc, areaHa, unit: 't C', pools: [], classes: [] } })
  const paraiba = payload({ recorteId: 'estados', featureId: 'paraiba', featureName: 'Paraíba', context: undefined, caatingaSharePct: 92.7 })

  it('gives Campina Grande its total, and its stock per hectare beside the Caatinga\'s (Figma 19591:13583)', () => {
    expect(cards(CG, municipio, CG_ANSWERS.estoque)).toEqual({
      total: { label: 'Estoque total de Campina Grande', value: '2,7', unit: 'milhões', caption: 'de toneladas de carbono' },
      density: [
        { key: 'here', label: 'Campina Grande (PB)', value: '46', unit: 't/ha', caption: 'de carbono em cada hectare' },
        { key: 'biome', label: 'Caatinga', value: '55', unit: 't/ha', caption: 'de carbono em cada hectare' },
      ],
    })
  })

  it('names a state after "de" with its article (Figma 19591:12689)', () => {
    const out = cards(paraiba, typeOf('estado'), stock(235_324_530.56, 5_126_354.82))!
    expect(out.total).toEqual({ label: 'Estoque total da Paraíba', value: '235', unit: 'milhões', caption: 'de toneladas de carbono' })
    expect(out.density.map((c) => [c.label, c.value])).toEqual([['Paraíba', '46'], ['Caatinga', '55']])
  })

  it('puts the scale word in the unit, and reads a total under a thousand tonnes without one', () => {
    expect(cards(PA, assentamento, PA_ANSWERS.estoque)!.total)
      .toEqual({ label: 'Estoque total de Serra do Monte', value: '211', unit: 'mil', caption: 'toneladas de carbono' })
    expect(cards(CG, municipio, stock(1_500_000))!.total).toMatchObject({ value: '1,5', unit: 'milhão', caption: 'de toneladas de carbono' })
    expect(cards(CG, municipio, stock(812.4))!.total).toEqual({ label: 'Estoque total de Campina Grande', value: '812', caption: 'toneladas de carbono' })
    expect(cards(CG, municipio, stock(1))!.total).toMatchObject({ value: '1', caption: 'tonelada de carbono' })
  })

  it('gives the biome one card per hectare, its own, and a territory without the biome\'s figure its own alone', () => {
    const caatinga = payload({ recorteId: 'bioma', featureName: 'Bioma Caatinga', context: undefined })
    const out = cards(caatinga, bioma, CG_ANSWERS.estoque)!
    expect(out.total.label).toBe('Estoque total da Caatinga')
    expect(out.density).toEqual([{ key: 'here', label: 'Caatinga', value: '46', unit: 't/ha', caption: 'de carbono em cada hectare' }])
    expect(cards(payload({ biome: { ...BIOME, stockDensityTcHa: null } }), municipio, CG_ANSWERS.estoque)!.density.map((c) => c.key))
      .toEqual(['here'])
  })

  it('has no cards without stock, without data, nor while the theme loads', () => {
    expect(cards(CG, municipio, stock(0, 0))).toBeNull()
    expect(cards(CG, municipio, answer(null, { theme: 'estoque' }))).toBeNull()
    expect(cards(CG, municipio, answer(null, { theme: 'estoque', status: 'unavailable', origin: null }))).toBeNull()
    expect(cards(CG, municipio)).toBeNull()
  })
})

describe('fluxCards', () => {
  const cards = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    fluxCards({ territory, type, response, script: SHIPPED_STORY_SCRIPT })
  const flux = (totalMgCo2e: number, forestAreaHa = 100, regionAreaHa = 2_000) =>
    answer({ theme: 'fluxo', totalMgCo2e, forestAreaHa, regionAreaHa })
  const paraiba = payload({ recorteId: 'estados', featureId: 'paraiba', featureName: 'Paraíba', context: undefined, caatingaSharePct: 92.7 })
  const perHaCard = (key: 'here' | 'biome', label: string, value: string) =>
    ({ key, label, value, unit: 't/ha', caption: 'de CO₂e por hectare com árvores' })
  const label = 'Saldo das áreas com árvores'

  it('gives Campina Grande its balance and class, and its carbon per hectare beside the Caatinga\'s (Figma 19591:13723)', () => {
    expect(cards(CG, municipio, CG_ANSWERS.fluxo)).toEqual({
      balance: {
        label, kind: 'removal', tag: 'Tirou carbono do ar', value: '462', unit: 'mil',
        caption: 'toneladas de CO₂e. As áreas com árvores tiraram mais carbono do que lançaram.',
      },
      perHa: {
        text:  'Toneladas de CO₂e tirados do ar por hectare com árvores.',
        cards: [perHaCard('here', 'Campina Grande (PB)', '58'), perHaCard('biome', 'Caatinga', '68')],
      },
    })
  })

  it('reads millions "de toneladas" (Figma 19591:12828)', () => {
    // Paraíba as the API returned it on 2026-11-29.
    const out = cards(paraiba, typeOf('estado'), flux(-52_762_971.71, 997_279.51, 5_236_069.74))!
    expect(out.balance).toEqual({
      label, kind: 'removal', tag: 'Tirou carbono do ar', value: '53', unit: 'milhões',
      caption: 'de toneladas de CO₂e. As áreas com árvores tiraram mais carbono do que lançaram.',
    })
    expect(out.perHa!.cards.map((c) => [c.label, c.value])).toEqual([['Paraíba', '53'], ['Caatinga', '68']])
  })

  it('tags an emission, and leaves the cards per hectare out where the Caatinga removed', () => {
    const out = cards(CG, municipio, flux(1_230))!
    expect(out.balance).toEqual({
      label, kind: 'emission', tag: 'Lançou carbono no ar', value: '1,2', unit: 'mil',
      caption: 'toneladas de CO₂e. As áreas com árvores lançaram mais carbono do que tiraram.',
    })
    expect(out.perHa).toBeNull()
  })

  it('says per hectare what an emission put in the air where the biome has no figure, the territory\'s card alone', () => {
    const out = cards(payload({ biome: { ...BIOME, fluxPerForestHaMg: null } }), municipio, flux(1_230))!
    expect(out.perHa).toEqual({
      text:  'Toneladas de CO₂e lançados no ar por hectare com árvores.',
      cards: [perHaCard('here', 'Campina Grande (PB)', '12')],
    })
  })

  it('gives the biome one card per hectare, its own', () => {
    const caatinga = payload({ recorteId: 'bioma', featureName: 'Bioma Caatinga', context: undefined })
    expect(cards(caatinga, bioma, CG_ANSWERS.fluxo)!.perHa!.cards).toEqual([perHaCard('here', 'Caatinga', '58')])
  })

  it('states an equilibrium without a class, and without cards per hectare', () => {
    const out = cards(CG, municipio, flux(0.4))!
    expect(out.balance).toEqual({
      label, kind: null, tag: null, value: '0',
      caption: 'toneladas de CO₂e. As áreas com árvores tiraram e lançaram no ar a mesma quantidade de carbono.',
    })
    expect(out.perHa).toBeNull()
  })

  it('has no cards without trees, without data, nor while the theme loads', () => {
    expect(cards(CG, municipio, flux(-500, 0))).toBeNull()
    expect(cards(CG, municipio, answer(null, { theme: 'fluxo' }))).toBeNull()
    expect(cards(CG, municipio, answer(null, { theme: 'fluxo', status: 'unavailable', origin: null }))).toBeNull()
    expect(cards(CG, municipio)).toBeNull()
  })
})

describe('stockLegendMarker', () => {
  const marker = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    stockLegendMarker({ territory, type, response, script: SHIPPED_STORY_SCRIPT })

  it('marks the stock per hectare on the map\'s ramp, as the mean of where it was measured (Figma 19591:12689, 19591:13583)', () => {
    const out = marker(CG, municipio, CG_ANSWERS.estoque)!
    expect(out.value).toBeCloseTo(46.0, 1)
    expect(out.label).toBe('Traço: 46 t/ha, média do município')
    const paraiba = payload({ recorteId: 'estados', featureName: 'Paraíba', context: undefined, caatingaSharePct: 92.7 })
    expect(marker(paraiba, typeOf('estado'), CG_ANSWERS.estoque)!.label).toBe('Traço: 46 t/ha, média da parte analisada')
    expect(marker(payload({ recorteId: 'terras_indigenas' }), typeOf('terra_indigena'), CG_ANSWERS.estoque)!.label)
      .toBe('Traço: 46 t/ha, média da terra indígena')
  })

  it('marks nothing without stock', () => {
    expect(marker(CG, municipio, answer({ theme: 'estoque', report: { totalTc: 0, areaHa: 0, unit: 't C', pools: [], classes: [] } }))).toBeNull()
    expect(marker(CG, municipio, answer(null, { theme: 'estoque' }))).toBeNull()
    expect(marker(CG, municipio)).toBeNull()
  })
})

describe('rainLegendMarker', () => {
  const marker = (territory: TerritoryPayload, type: TerritoryType, response?: ThemeResponse) =>
    rainLegendMarker({ territory, type, response, script: SHIPPED_STORY_SCRIPT })

  it('marks the year\'s rain on the map\'s ramp, where it was measured (Figma 19591:12116, 19591:13013)', () => {
    expect(marker(CG, municipio, CG_ANSWERS.chuva)).toEqual({ value: 512.1, label: 'Traço: 512 mm, média de 2025 no município' })
    const paraiba = payload({ recorteId: 'estados', featureName: 'Paraíba', context: undefined, caatingaSharePct: 92.7 })
    expect(marker(paraiba, typeOf('estado'), CG_ANSWERS.chuva)!.label).toBe('Traço: 512 mm, média de 2025 na parte analisada')
    expect(marker(PA, assentamento, PA_ANSWERS.chuva)!.label).toBe('Traço: 300 mm, média de 2025 no assentamento')
  })

  it('marks nothing without the year\'s rain', () => {
    expect(marker(CG, municipio, CG_RAIN_WITHOUT_2025)).toBeNull()
    expect(marker(CG, municipio, answer(null, { theme: 'chuva' }))).toBeNull()
    expect(marker(CG, municipio)).toBeNull()
  })
})

describe('every answer', () => {
  // The longest question is the stock one of the report's frames (Figma
  // 19591:12689), at 15 words.
  it('keeps questions within 15 words, answers with their figure within 40, and nothing unfilled', () => {
    expect(answers.length).toBeGreaterThan(20)
    for (const a of answers) {
      expect(words(a.question), a.question).toBeLessThanOrEqual(15)
      // The big figure is part of the answer the visitor reads.
      const said = [a.headline?.value, a.headline?.unit, a.sentence].filter(Boolean).join(' ')
      expect(words(said), said).toBeLessThanOrEqual(40)
    }

    const lines = answers.flatMap((a) => [a.question, a.sentence, a.headline?.value ?? '', a.headline?.unit ?? ''])
    for (const line of lines) expect(line).not.toMatch(/[{}]|undefined|NaN/)
  })
})

describe('territoryIndicators', () => {
  const JUAZEIRO = payload({
    featureName: 'Juazeiro', context: 'BA', areaHa: 672_000, biomaAreaHa: 86_000_000,
    areaRank: { position: 40, total: 1210 },
  })

  it('gives a territory its share of the biome and its rank by area', () => {
    expect(territoryIndicators({ territory: JUAZEIRO, type: assentamento, script: SHIPPED_STORY_SCRIPT })).toEqual([
      { value: '0,8%', text: 'do bioma Caatinga fica neste assentamento' },
      { value: '40º', text: 'maior entre os 1.210 assentamentos' },
    ])
  })

  it('places a state\'s share of the biome in the state, and ranks it among the states with area in the biome (Figma 19591:12020)', () => {
    const paraiba = payload({
      recorteId: 'estados', featureId: 'paraiba', featureName: 'Paraíba', context: undefined,
      areaHa: 5_236_077, biomaAreaHa: 86_262_610, caatingaSharePct: 92.7, areaRank: { position: 5, total: 9 },
    })
    expect(territoryIndicators({ territory: paraiba, type: typeOf('estado'), script: SHIPPED_STORY_SCRIPT })).toEqual([
      { value: '6,1%', text: 'do bioma Caatinga fica na Paraíba' },
      { value: '5º', text: 'maior entre os 9 estados com área na Caatinga' },
    ])
    const pernambuco = payload({ ...paraiba, featureId: 'pernambuco', featureName: 'Pernambuco', areaHa: 7_000_000 })
    expect(territoryIndicators({ territory: pernambuco, type: typeOf('estado'), script: SHIPPED_STORY_SCRIPT })[0].text)
      .toBe('do bioma Caatinga fica em Pernambuco')
  })

  it('places the share of a feminine unit in it', () => {
    const ti = payload({ recorteId: 'terras_indigenas', areaHa: 100_000 })
    expect(territoryIndicators({ territory: ti, type: typeOf('terra_indigena'), script: SHIPPED_STORY_SCRIPT })[0].text)
      .toBe('do bioma Caatinga fica nesta terra indígena')
  })

  it('gives a municipality its rank alone, since it enters whole past the biome edge', () => {
    expect(territoryIndicators({ territory: JUAZEIRO, type: municipio, script: SHIPPED_STORY_SCRIPT })).toEqual([
      { value: '40º', text: 'maior entre os 1.210 municípios' },
    ])
  })

  it('agrees the rank with a feminine type', () => {
    const ti = payload({ areaRank: { position: 3, total: 50 } })
    expect(territoryIndicators({ territory: ti, type: typeOf('terra_indigena'), script: SHIPPED_STORY_SCRIPT }).at(-1))
      .toEqual({ value: '3ª', text: 'maior entre as 50 terras indígenas' })
  })

  it('gives the biome no card', () => {
    expect(territoryIndicators({ territory: CG, type: bioma, script: SHIPPED_STORY_SCRIPT })).toEqual([])
  })

  it('leaves out a share under 0,1%, which would only read "menos de 0,1%"', () => {
    // Campina Grande's 59.553 ha, of 86,6 million: 0,07% of the biome.
    expect(territoryIndicators({ territory: payload({ areaRank: { position: 120, total: 1210 } }), type: assentamento, script: SHIPPED_STORY_SCRIPT }))
      .toEqual([{ value: '120º', text: 'maior entre os 1.210 assentamentos' }])
    expect(territoryIndicators({ territory: CG, type: assentamento, script: SHIPPED_STORY_SCRIPT })).toEqual([])
  })

  it('shows a share from 0,1% up', () => {
    const tenth = payload({ areaHa: 86_000, biomaAreaHa: 86_000_000 })
    expect(territoryIndicators({ territory: tenth, type: assentamento, script: SHIPPED_STORY_SCRIPT })).toEqual([{ value: '0,1%', text: 'do bioma Caatinga fica neste assentamento' }])
  })
})
