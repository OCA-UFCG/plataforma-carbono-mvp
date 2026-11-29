import { describe, expect, it } from 'vitest'
import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ClassTag from '@/components/territorios/kpi/ClassTag'
import CountCard from '@/components/territorios/kpi/CountCard'
import KpiCard from '@/components/territorios/kpi/KpiCard'
import KpiPair from '@/components/territorios/kpi/KpiPair'
import ShareBar from '@/components/territorios/kpi/ShareBar'
import StatTile from '@/components/territorios/kpi/StatTile'
import { spokenValue } from '@/lib/territorios/spoken'

const html = <P extends object>(component: ComponentType<P>, props: P) => renderToStaticMarkup(createElement(component, props))

/** The text a sighted visitor reads, tags dropped. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('spokenValue', () => {
  it('reads each unit in words', () => {
    expect(spokenValue('93', '%')).toBe('93 por cento')
    expect(spokenValue('52.361', 'km²')).toBe('52.361 quilômetros quadrados')
    expect(spokenValue('1.082', 'mm')).toBe('1.082 milímetros')
    expect(spokenValue('55', 't/ha')).toBe('55 toneladas por hectare')
    expect(spokenValue('120', 'mil')).toBe('120 mil')
    expect(spokenValue('2,7', 'milhões')).toBe('2,7 milhões')
    // The area card prints hectares below 10 km² (areaParts).
    expect(spokenValue('12', 'ha')).toBe('12 hectares')
  })

  it('reads any other unit as written, and a number alone without one', () => {
    expect(spokenValue('462', 't de CO₂e')).toBe('462 t de CO₂e')
    expect(spokenValue('446')).toBe('446')
  })

  it('reads "<" as "menos de"', () => {
    expect(spokenValue('< 0,1', '%')).toBe('menos de 0,1 por cento')
  })
})

describe('KpiCard', () => {
  const PARAIBA = {
    size: 'large' as const, label: 'Dentro da Caatinga', value: '93', unit: '%',
    caption: 'da Paraíba está na Caatinga', color: '#587c22',
  }

  it('reads its number in words and hides the digits and the unit from assistive tech', () => {
    const markup = html(KpiCard, PARAIBA)
    expect(markup).toContain('aria-label="93 por cento"')
    expect(markup).toMatch(/role="img" aria-label="93 por cento"[^>]*><span class="territorios-kpi-valor" aria-hidden="true">93<\/span><span class="territorios-kpi-unidade" aria-hidden="true">%<\/span><\/p>/)
  })

  it('lays out the label, the number in its color and the caption, at the size asked', () => {
    const markup = html(KpiCard, PARAIBA)
    expect(markup).toContain('class="territorios-kpi territorios-kpi--large"')
    expect(markup).toContain('style="color:#587c22"')
    expect(text(markup)).toBe('Dentro da Caatinga 93 % da Paraíba está na Caatinga')
    expect(html(KpiCard, { ...PARAIBA, size: 'medium' })).toContain('class="territorios-kpi territorios-kpi--medium"')
  })

  it('draws a tab\'s one wide figure as the hero card of the rain and flux frames (Figma 19591:12116)', () => {
    const markup = html(KpiCard, {
      size: 'hero', label: 'Paraíba em 2025', value: '606', unit: 'mm', color: '#8f5429',
      caption: 'de chuva em 2025, 23% abaixo da média histórica da Paraíba',
    })
    expect(markup).toContain('class="territorios-kpi territorios-kpi--hero"')
    expect(markup).toContain('aria-label="606 milímetros"')
    expect(text(markup)).toBe('Paraíba em 2025 606 mm de chuva em 2025, 23% abaixo da média histórica da Paraíba')
  })

  it('leaves out the unit and the caption it was not given', () => {
    const markup = html(KpiCard, { size: 'medium', label: 'Ano', value: '2025', color: '#2f6f82' })
    expect(markup).toContain('aria-label="2025"')
    expect(markup).not.toContain('territorios-kpi-unidade')
    expect(markup).not.toContain('territorios-kpi-legenda')
  })

  it('puts a tag at the top right, beside the label', () => {
    const markup = html(KpiCard, { ...PARAIBA, tag: createElement(ClassTag, { kind: 'seco', label: 'Ano seco' }) })
    expect(markup).toMatch(/<div class="territorios-kpi-topo"><p class="territorios-kpi-rotulo">Dentro da Caatinga<\/p><span class="territorios-tag territorios-tag--seco" style="[^"]+">Ano seco<\/span><\/div>/)
  })
})

describe('KpiPair', () => {
  const card = (key: string, label: string, value: string, color: string) => ({ key, label, value, unit: '%', caption: `legenda ${label}`, color })

  // The territory beside the Caatinga, as the Uso da terra and Fogo frames draw them (19591:12316, 19591:12454).
  it('sets the territory\'s large card beside the Caatinga\'s in one row, each in its color', () => {
    const markup = html(KpiPair, { cards: [card('here', 'Paraíba', '9,5', '#c2561f'), card('biome', 'Caatinga', '12', '#587c22')] })
    expect(markup).toMatch(/^<div class="territorios-kpi-linha"><div class="territorios-kpi territorios-kpi--large">/)
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(2)
    expect(text(markup)).toBe('Paraíba 9,5 % legenda Paraíba Caatinga 12 % legenda Caatinga')
    expect(markup).toContain('style="color:#c2561f" role="img" aria-label="9,5 por cento"')
    expect(markup).toContain('style="color:#587c22" role="img" aria-label="12 por cento"')
  })

  it('lets one card alone take the row', () => {
    const markup = html(KpiPair, { cards: [card('here', 'Caatinga', '12', '#c2561f')] })
    expect(markup.match(/class="territorios-kpi territorios-kpi--large"/g)).toHaveLength(1)
  })
})

describe('CountCard', () => {
  it('greys a zero and its icon, the sentence still plural', () => {
    const markup = html(CountCard, { kind: 'indigenous', count: 0, scope: 'no município' })
    expect(markup).toContain('territorios-kpi--zero')
    expect(markup).toMatch(/<p class="territorios-kpi-valor"[^>]*>0<\/p>/)
    expect(markup).toContain('terras indígenas no município')
    expect(markup.match(/color:#94a6ac/g)).toHaveLength(2)
  })

  it('says one in the singular', () => {
    const markup = html(CountCard, { kind: 'quilombola', count: 1, scope: 'no município' })
    expect(markup).toContain('território quilombola no município')
    expect(markup).not.toContain('territorios-kpi--zero')
    expect(markup.match(/color:#526f78/g)).toHaveLength(2)
  })

  it('says more than one in the plural, with the thousands dot', () => {
    const markup = html(CountCard, { kind: 'settlement', count: 1994, scope: 'na área analisada' })
    expect(text(markup)).toBe('Assentamentos 1.994 assentamentos na área analisada')
    expect(markup).toContain('color:#002b39')
  })

  it('heads each kind with its label and icon, the icon hidden from assistive tech', () => {
    const indigenous = html(CountCard, { kind: 'indigenous', count: 3, scope: 'no bioma' })
    expect(indigenous).toContain('<span class="territorios-kpi-icone territorios-kpi-icone--indigenous" aria-hidden="true" style="color:#27725b"></span>')
    expect(text(indigenous)).toBe('Indígenas 3 terras indígenas no bioma')
    expect(text(html(CountCard, { kind: 'quilombola', count: 41, scope: 'no bioma' }))).toBe('Quilombolas 41 territórios quilombolas no bioma')
  })
})

describe('StatTile', () => {
  it('shows a figure over its words', () => {
    const markup = html(StatTile, { value: '6,1%', text: 'do bioma Caatinga fica na Paraíba' })
    expect(markup).toBe(
      '<div class="territorios-kpi-tile"><p class="territorios-kpi-tile-valor">6,1%</p><p class="territorios-kpi-tile-texto">do bioma Caatinga fica na Paraíba</p></div>',
    )
  })
})

describe('ShareBar', () => {
  it('splits a partial territory into the analysed part and the part left out', () => {
    const markup = html(ShareBar, { insidePct: 92.7, color: '#587c22', partial: true })
    expect(text(markup)).toBe('93% Dentro da Caatinga · analisada 7% Fora da Caatinga · não analisada')
    expect(markup).toContain('style="width:92.7%;background:#587c22"')
  })

  it('draws a territory inside the biome whole, with no part outside', () => {
    const markup = html(ShareBar, { insidePct: 100, color: '#587c22', partial: false })
    expect(text(markup)).toBe('100% Dentro da Caatinga · analisada')
    expect(markup).not.toContain('Fora da Caatinga')
  })

  it('does not call the outside part of a municipality analysed whole "não analisada"', () => {
    const markup = html(ShareBar, { insidePct: 60, color: '#587c22', partial: false })
    expect(text(markup)).toBe('60% Dentro da Caatinga 40% Fora da Caatinga')
    expect(markup).not.toContain('analisada')
  })

  it('makes the two printed shares add up to 100%', () => {
    // 92,5% prints as 93%, so the part outside reads 7%, not 8%.
    expect(text(html(ShareBar, { insidePct: 92.5, color: '#587c22', partial: true }))).toContain('7% Fora da Caatinga')
    // 5,6% prints with a decimal, and so does the part outside: 94,4%, not 94%.
    expect(text(html(ShareBar, { insidePct: 5.6, color: '#587c22', partial: true })))
      .toBe('5,6% Dentro da Caatinga · analisada 94,4% Fora da Caatinga · não analisada')
    // 9,96% prints as 10%, a whole number, and so does its complement.
    expect(text(html(ShareBar, { insidePct: 9.96, color: '#587c22', partial: true }))).toContain('10% Dentro da Caatinga · analisada 90% Fora')
  })

  it('hides the bar itself, which the legend under it reads in words', () => {
    expect(html(ShareBar, { insidePct: 92.7, color: '#587c22', partial: true })).toContain('<div class="territorios-kpi-barra" aria-hidden="true">')
  })
})

describe('ClassTag', () => {
  it('draws a pill in the class colors of the handoff: text, fill and border', () => {
    expect(html(ClassTag, { kind: 'chuvoso', label: 'Ano chuvoso' })).toBe(
      '<span class="territorios-tag territorios-tag--chuvoso" style="color:#1f5a6b;background:#e1eef1;border-color:#2f6f82">Ano chuvoso</span>',
    )
    expect(html(ClassTag, { kind: 'seco', label: 'Ano seco' })).toContain('style="color:#8f5429;background:#f6ece3;border-color:#b8794a"')
    expect(html(ClassTag, { kind: 'normal', label: 'Ano normal' })).toContain('style="color:#3d5560;background:#edf1f2;border-color:#8fa3ab"')
    expect(html(ClassTag, { kind: 'removal', label: 'Remoção' })).toContain('style="color:#1b6464;background:#e0f1f1;border-color:#2a8f8f"')
    expect(html(ClassTag, { kind: 'emission', label: 'Emissão' })).toContain('style="color:#8f2a20;background:#f8e5e2;border-color:#c0392b"')
  })
})
