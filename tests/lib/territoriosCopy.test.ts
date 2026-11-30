import { describe, expect, it } from 'vitest'
import { RAIN_LAST_YEAR } from '@/config/territorios/story'
import { SHIPPED_STORY_SCRIPT, storyScript } from '@/config/territorios/storyScript'
import type { TerritoryNames } from '@/lib/territorios/territoryNames'
import { copyFromEntry, type CopyType } from '@/lib/content/site/model'
import { TERRITORIOS_COPY, territoriosCopyDefaults, type TerritoriosCopy } from '@/lib/content/territorios'
import { SITE_COPY_TYPES } from '@/lib/content/site/types'

describe('the Territórios copy', () => {
  it('has a type per tab, in the order of the tabs, between the presentation and "Sobre os dados"', () => {
    expect(Object.values(TERRITORIOS_COPY).map((t) => t.id)).toEqual([
      'territoriosApresentacao', 'territoriosTerritorio', 'territoriosChuva', 'territoriosUso',
      'territoriosFogo', 'territoriosEstoque', 'territoriosFluxo', 'territoriosSobreDados',
    ])
  })

  // Provisioning, the round-trip checks and the space test all walk this list.
  it('is provisioned with the institutional copy', () => {
    for (const type of Object.values(TERRITORIOS_COPY)) expect(SITE_COPY_TYPES, type.id).toContain(type)
  })

  it('gives every tab its question', () => {
    const copy = territoriosCopyDefaults()

    for (const tab of [copy.territorio, copy.chuva, copy.uso, copy.fogo, copy.estoque, copy.fluxo]) {
      expect(tab.pergunta).toMatch(/\?$/)
    }
  })

  it('gives every tab its Caatinga Interativa box, with its glossary term, and its source', () => {
    const copy = territoriosCopyDefaults()

    for (const tab of [copy.territorio, copy.chuva, copy.uso, copy.fogo, copy.estoque, copy.fluxo]) {
      expect(tab.porqueTitulo).toMatch(/\?$/)
      expect(tab.porqueTexto.match(/\{termo\}/g)).toHaveLength(1)
      expect(tab.porqueTermo).not.toBe('')
      expect(tab.termoTitulo).not.toBe('')
      expect(tab.termoTexto).not.toBe('')
      expect(tab.termoBotao).toMatch(/^Entender /)
      expect(tab.fonte).not.toBe('')
    }
  })

  it('declares the glossary term\'s three fields on every tab type', () => {
    const { territorio, chuva, uso, fogo, estoque, fluxo } = TERRITORIOS_COPY
    for (const type of [territorio, chuva, uso, fogo, estoque, fluxo]) {
      expect(type.fields, type.id).toHaveProperty('termoTitulo', expect.objectContaining({ kind: 'line', name: 'Interativa · Termo' }))
      expect(type.fields, type.id).toHaveProperty('termoTexto', expect.objectContaining({ kind: 'line', name: 'Interativa · Texto do termo' }))
      expect(type.fields, type.id).toHaveProperty('termoBotao', expect.objectContaining({ kind: 'line', name: 'Interativa · Botão' }))
    }
  })

  // An editor finds a field by the name the description quotes: "Número ·
  // Unidade" names one field, "Resposta · …" every field it opens.
  it('quotes in each tab\'s description only fields its type declares', () => {
    const { territorio, chuva, uso, fogo, estoque, fluxo } = TERRITORIOS_COPY
    for (const type of [territorio, chuva, uso, fogo, estoque, fluxo]) {
      const names = Object.values(type.fields).map((field) => field.name)
      const quoted = [...type.description.matchAll(/"([^"]+ · [^"]+)"/g)].map((match) => match[1])
      expect(quoted.length, type.id).toBeGreaterThan(0)
      for (const name of quoted) {
        const matches = name.endsWith('…')
          ? names.some((field) => field.startsWith(name.slice(0, -1)))
          : names.includes(name)
        expect(matches, `${type.id}: "${name}"`).toBe(true)
      }
    }
  })

  it('lists no answers for the Território tab, which shows its cards instead', () => {
    expect(TERRITORIOS_COPY.territorio.description).not.toMatch(/respostas/)
    expect(TERRITORIOS_COPY.territorio.description).toMatch(/"Resposta · …" e "Sobre os dados · …" não aparecem mais/)
  })

  it('marks "Sobre os dados" as legacy, since the page no longer shows it', () => {
    expect(TERRITORIOS_COPY.sobre.description).toMatch(/^LEGADO: nenhum campo deste tipo aparece mais/)
  })
})

// The shipped copy with one type's entry as an editor left it.
function edited<Key extends keyof TerritoriosCopy>(key: Key, entry: Record<string, unknown>): TerritoriosCopy {
  return { ...territoriosCopyDefaults(), [key]: copyFromEntry(TERRITORIOS_COPY[key] as CopyType, entry) } as TerritoriosCopy
}

const PARAIBA: TerritoryNames = { name: 'Paraíba', title: 'Paraíba', the: 'a Paraíba', of: 'da Paraíba' }

describe('storyScript', () => {
  it('fills the year of the rain question from config/territorios/story.ts', () => {
    expect(SHIPPED_STORY_SCRIPT.question('chuva', PARAIBA)).toBe(`${RAIN_LAST_YEAR} foi um ano seco ou chuvoso aqui?`)
  })

  it('names the territory in the shipped fire question', () => {
    expect(SHIPPED_STORY_SCRIPT.question('fogo', PARAIBA)).toBe('Como o fogo afetou a Paraíba ao longo do tempo?')
  })

  it('takes an edited question naming the territory where the shipped one does', () => {
    expect(storyScript(edited('fogo', { pergunta: 'Quanto {territorio} queimou?' })).question('fogo', PARAIBA))
      .toBe('Quanto a Paraíba queimou?')
  })

  it('carries an edited question to the story, with its year filled', () => {
    expect(storyScript(edited('chuva', { pergunta: 'Choveu em {anoFinal}?' })).question('chuva', PARAIBA))
      .toBe(`Choveu em ${RAIN_LAST_YEAR}?`)
  })

  it('keeps the shipped question when the edit names a placeholder the tab does not fill', () => {
    expect(storyScript(edited('chuva', { pergunta: 'Choveu em {ano}?' })).question('chuva', PARAIBA))
      .toBe(`${RAIN_LAST_YEAR} foi um ano seco ou chuvoso aqui?`)
  })

  it('names the territory in a question, with its article', () => {
    const copy = territoriosCopyDefaults()
    const script = storyScript({
      ...copy,
      fogo:    { ...copy.fogo, pergunta: 'Como o fogo afetou {territorio} ao longo do tempo?' },
      estoque: { ...copy.estoque, pergunta: 'Quanto carbono há no solo {doTerritorio}?' },
    })
    expect(script.question('fogo', PARAIBA)).toBe('Como o fogo afetou a Paraíba ao longo do tempo?')
    expect(script.question('estoque', PARAIBA)).toBe('Quanto carbono há no solo da Paraíba?')
  })

  it('splits the box\'s text around its term, and reads without one when the term is gone', () => {
    expect(SHIPPED_STORY_SCRIPT.drawer.chuva.text).toEqual({
      before: 'Na Caatinga, a chuva é um dos principais fatores que regulam a ',
      term:   'fotossíntese',
      after:  '.',
    })
    expect(storyScript(edited('chuva', { porqueTexto: 'A chuva regula a fotossíntese.' })).drawer.chuva.text)
      .toEqual({ before: 'A chuva regula a fotossíntese.', term: null, after: '' })
  })

  it('gives every tab a Caatinga Interativa box with its term, its button and its source', () => {
    expect(SHIPPED_STORY_SCRIPT.drawer.territorio).toMatchObject({
      title:     'Por que o recorte importa?',
      termTitle: 'Bioma Caatinga',
      termText:  'Veja o que define o bioma e onde ele está.',
      button:    'Entender o bioma Caatinga',
      source:    'IBGE (limites territoriais e limite do bioma)',
    })
    expect(SHIPPED_STORY_SCRIPT.drawer.fogo).toMatchObject({
      title: 'Por que o fogo importa?', termTitle: 'Queimadas', button: 'Entender as queimadas', source: 'MapBiomas Fogo, coleção 3',
    })
    expect(Object.keys(SHIPPED_STORY_SCRIPT.drawer)).toEqual(['territorio', 'chuva', 'uso', 'fogo', 'estoque', 'fluxo'])
  })

  it('reads the box\'s text whole, its term plain and the territory named', () => {
    expect(SHIPPED_STORY_SCRIPT.drawerText('territorio', PARAIBA)).toBe(
      'Os dados de carbono desta plataforma são calculados para o bioma Caatinga. Saber quanto da Paraíba está dentro dele mostra a que parte do mapa as próximas abas se referem.',
    )
    expect(SHIPPED_STORY_SCRIPT.drawerText('fluxo', PARAIBA)).toBe(
      'A vegetação tira CO₂ do ar ao crescer e o devolve quando é desmatada, queimada ou degradada. Essas trocas são os fluxos de carbono da Paraíba.',
    )
    expect(SHIPPED_STORY_SCRIPT.drawerText('chuva', PARAIBA)).toBe(
      'Na Caatinga, a chuva é um dos principais fatores que regulam a fotossíntese.',
    )
    // Figma 19591:12689 and 19591:13583.
    expect(SHIPPED_STORY_SCRIPT.drawerText('estoque', PARAIBA)).toBe(
      'O carbono está presente nos troncos, galhos, folhas e raízes das plantas, além da matéria orgânica do solo. Esses reservatórios podem ser afetados pelas mudanças no uso da terra.',
    )
  })

  it('takes an edited box text naming the territory where the shipped one does', () => {
    expect(storyScript(edited('territorio', { porqueTexto: 'O {termo} cobre parte {doTerritorio}.' })).drawerText('territorio', PARAIBA))
      .toBe('O bioma Caatinga cobre parte da Paraíba.')
  })

  // The uso, fogo and chuva questions show an editor {anoInicial}; the flux
  // question fills no year.
  it('keeps the shipped question when the edit copies a placeholder into a tab that fills none', () => {
    expect(storyScript(edited('fluxo', { pergunta: 'O carbono mudou desde {anoInicial}?' })).question('fluxo', PARAIBA))
      .toBe('Entre 2001 e 2024, as áreas com árvores tiraram ou lançaram carbono do ar?')
  })

  it('carries the edited presentation', () => {
    expect(storyScript(edited('apresentacao', { titulo: 'Escolha um território' })).intro.title).toBe('Escolha um território')
  })
})
