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

  it('gives every theme a "Por que importa?" box with its linked word and its source', () => {
    const copy = territoriosCopyDefaults()

    for (const tab of [copy.chuva, copy.uso, copy.fogo, copy.estoque, copy.fluxo]) {
      expect(tab.porqueTitulo).toMatch(/\?$/)
      expect(tab.porqueTexto.match(/\{termo\}/g)).toHaveLength(1)
      expect(tab.porqueTermo).not.toBe('')
      expect(tab.fonte).not.toBe('')
    }
  })
})

// The shipped copy with one type's entry as an editor left it.
function edited<Key extends keyof TerritoriosCopy>(key: Key, entry: Record<string, unknown>): TerritoriosCopy {
  return { ...territoriosCopyDefaults(), [key]: copyFromEntry(TERRITORIOS_COPY[key] as CopyType, entry) } as TerritoriosCopy
}

const PARAIBA: TerritoryNames = { name: 'Paraíba', title: 'Paraíba', the: 'a Paraíba', of: 'da Paraíba' }

describe('storyScript', () => {
  it('fills the year of the rain question from config/territorios/story.ts', () => {
    expect(SHIPPED_STORY_SCRIPT.question('chuva', PARAIBA)).toBe(`Como foi a chuva em ${RAIN_LAST_YEAR}?`)
  })

  it('carries an edited question to the story, with its year filled', () => {
    expect(storyScript(edited('chuva', { pergunta: 'Choveu em {anoFinal}?' })).question('chuva', PARAIBA))
      .toBe(`Choveu em ${RAIN_LAST_YEAR}?`)
  })

  it('keeps the shipped question when the edit names a placeholder the tab does not fill', () => {
    expect(storyScript(edited('chuva', { pergunta: 'Choveu em {ano}?' })).question('chuva', PARAIBA))
      .toBe(`Como foi a chuva em ${RAIN_LAST_YEAR}?`)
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

  it('splits the "Por que importa?" text around its linked word, and reads without a link when the word is gone', () => {
    expect(SHIPPED_STORY_SCRIPT.why.chuva.text).toEqual({
      before: 'Na Caatinga, a chuva é um dos principais fatores que regulam a ',
      term:   'fotossíntese',
      after:  '.',
    })
    expect(storyScript(edited('chuva', { porqueTexto: 'A chuva regula a fotossíntese.' })).why.chuva.text)
      .toEqual({ before: 'A chuva regula a fotossíntese.', term: null, after: '' })
  })

  // The uso, fogo and chuva questions show an editor {anoInicial}; the flux
  // question fills no year.
  it('keeps the shipped question when the edit copies a placeholder into a tab that fills none', () => {
    expect(storyScript(edited('fluxo', { pergunta: 'O carbono mudou desde {anoInicial}?' })).question('fluxo', PARAIBA))
      .toBe('As áreas com árvores tiraram ou lançaram carbono do ar?')
  })

  it('carries the edited presentation', () => {
    expect(storyScript(edited('apresentacao', { titulo: 'Escolha um território' })).intro.title).toBe('Escolha um território')
  })
})
