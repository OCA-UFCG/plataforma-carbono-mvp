import { describe, expect, it } from 'vitest'
import {
  nextStep,
  previousStep,
  sheetPath,
  sheetSteps,
  sheetsSettled,
  stepFromQuery,
  storyPath,
  wantedThemes,
} from '@/lib/territorios/storyTabs'

describe('wantedThemes', () => {
  it('asks for the next theme from the territory tab, which has none of its own', () => {
    expect(wantedThemes('territorio')).toEqual(['chuva'])
  })

  it('asks for a theme tab and the one after it, in reading order', () => {
    expect(wantedThemes('uso')).toEqual(['uso', 'fogo'])
  })

  it('asks only for the flux theme on the last tab', () => {
    expect(wantedThemes('fluxo')).toEqual(['fluxo'])
  })
})

describe('nextStep', () => {
  it('walks the tabs in order and stops at the flux tab', () => {
    expect(nextStep('territorio')).toBe('chuva')
    expect(nextStep('estoque')).toBe('fluxo')
    expect(nextStep('fluxo')).toBeNull()
  })
})

describe('previousStep', () => {
  it('walks the tabs back and stops at the territory tab', () => {
    expect(previousStep('fluxo')).toBe('estoque')
    expect(previousStep('chuva')).toBe('territorio')
    expect(previousStep('territorio')).toBeNull()
  })
})

describe('stepFromQuery', () => {
  it('opens the tab an address names, or the territory tab for anything else', () => {
    expect(stepFromQuery('fogo')).toBe('fogo')
    // Addresses from before the summary was taken out named it.
    expect(stepFromQuery('resumo')).toBe('territorio')
    // Addresses from before 13deade named a degradation step.
    expect(stepFromQuery('degradacao')).toBe('territorio')
    expect(stepFromQuery('')).toBe('territorio')
  })
})

describe('storyPath', () => {
  it('holds the screen in the query, so the section works on any path', () => {
    expect(storyPath('/territorios', null, '', 'territorio')).toBe('/territorios')
    expect(storyPath('/territorios', 'municipios', '', 'territorio')).toBe('/territorios?recorte=municipios')
    expect(storyPath('/', 'municipios', 'juazeiro', 'fogo')).toBe('/?recorte=municipios&feicao=juazeiro&etapa=fogo')
  })
})

describe('sheetPath', () => {
  const origin = 'https://beta-carbono-caatinga.oca.ufcg.edu.br'

  it('links a sheet to its own tab, the territory tab without etapa (Figma 19591:17198)', () => {
    expect(sheetPath(origin, 'estados', 'paraiba', 'territorio'))
      .toBe('https://beta-carbono-caatinga.oca.ufcg.edu.br/territorios?recorte=estados&feicao=paraiba')
    expect(sheetPath(origin, 'estados', 'paraiba', 'chuva').endsWith('&etapa=chuva')).toBe(true)
    expect(sheetPath(origin, 'municipios', 'campina-grande', 'fluxo'))
      .toBe('https://beta-carbono-caatinga.oca.ufcg.edu.br/territorios?recorte=municipios&feicao=campina-grande&etapa=fluxo')
  })
})

describe('sheetSteps', () => {
  it('builds the open tab alone, or every tab in reading order', () => {
    expect(sheetSteps('tab', 'fogo')).toEqual(['fogo'])
    expect(sheetSteps('all', 'fogo')).toEqual(['territorio', 'chuva', 'uso', 'fogo', 'estoque', 'fluxo'])
  })
})

describe('sheetsSettled', () => {
  const loading = { kind: 'loading' } as const
  const failed = { kind: 'failed', rateLimited: false } as const
  const ready = { kind: 'ready' } as const

  it("waits for every sheet's theme, the territory's needing none", () => {
    expect(sheetsSettled(['territorio'], {})).toBe(true)
    expect(sheetsSettled(['territorio', 'chuva'], { chuva: loading })).toBe(false)
    expect(sheetsSettled(['territorio', 'chuva'], {})).toBe(false)
    expect(sheetsSettled(['chuva', 'uso'], { chuva: ready, uso: ready })).toBe(true)
  })

  it('counts a failed theme as settled: its sheet says it is unavailable', () => {
    expect(sheetsSettled(['chuva', 'fogo'], { chuva: ready, fogo: failed })).toBe(true)
  })
})
