import { describe, expect, it } from 'vitest'
import { nextStep, previousStep, stepFromQuery, storyPath, wantedThemes } from '@/lib/territorios/storyTabs'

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
