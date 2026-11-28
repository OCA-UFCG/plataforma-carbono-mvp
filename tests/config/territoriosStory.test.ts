import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import appConfig from '@/config/mapa/layers.json'
import { LAYER_META } from '@/config/mapa/layerMeta'
import { CHOOSER } from '@/config/territorios/chooserScript'
import {
  clippedToBiome,
  GLOSSARY_SLUGS,
  LAND_USE_FIRST_YEAR,
  LAND_USE_LAST_YEAR,
  LAND_USE_SERIES_YEARS,
  RAIN_FIRST_YEAR,
  RAIN_LAST_YEAR,
  STORY_THEMES,
  TERRITORY_TYPES,
  storyTheme,
} from '@/config/territorios/story'
import { STATE_LOCATIVE } from '@/config/territorios/storyScript'
import { TERMOS } from '@/lib/glossario/termos'
import { listFeicoes } from '@/lib/mapa/recorteRegistry'
import { ano, paradas } from '@/lib/mapa/temporal'
import type { LayerConfig } from '@/types/mapa'

const layers = appConfig.layers as LayerConfig[]

function yearsOf(layerId: string): string[] {
  const layer = layers.find((l) => l.id === layerId)
  const temporal = layer?.type === 'raster' ? layer.gee?.temporal : undefined
  return temporal ? paradas(temporal).map(ano) : []
}

describe('STORY_THEMES', () => {
  it('names raster layers of layers.json that LAYER_META gives a source', () => {
    for (const theme of STORY_THEMES) {
      const layer = layers.find((l) => l.id === theme.layerId)
      expect(layer?.type).toBe('raster')
      expect(LAYER_META[theme.layerId]?.source).toBeTruthy()
    }
  })

  it('asks the land use and rain layers only for years they have', () => {
    // Every year the series reads and the comparator offers, 1985 to 2025.
    const landUseYears = yearsOf(storyTheme('uso').layerId)
    expect(LAND_USE_SERIES_YEARS).toEqual(Array.from({ length: 41 }, (_, i) => LAND_USE_FIRST_YEAR + i))
    expect(LAND_USE_SERIES_YEARS.at(-1)).toBe(LAND_USE_LAST_YEAR)
    for (const year of LAND_USE_SERIES_YEARS) expect(landUseYears).toContain(String(year))

    const rainYears = yearsOf(storyTheme('chuva').layerId)
    expect(rainYears).toContain(String(RAIN_FIRST_YEAR))
    expect(rainYears).toContain(String(RAIN_LAST_YEAR))
  })
})

describe('GLOSSARY_SLUGS', () => {
  // The story links /glossario?termo=<slug> without importing the terms, whose
  // texts would ride into its bundle; an unknown slug opens the first term.
  it('names a term the Glossário has, for every tab that has one', () => {
    const slugs = TERMOS.map((t) => t.slug)
    for (const [step, slug] of Object.entries(GLOSSARY_SLUGS)) {
      if (slug !== null) expect(slugs, step).toContain(slug)
    }
  })

  // "Bioma Caatinga" and "Queimadas" are not terms of the Glossário yet.
  it('gives each tab the term of the handoff', () => {
    expect(GLOSSARY_SLUGS).toEqual({
      territorio: null,
      chuva:      'fotossintese',
      uso:        'degradacao',
      fogo:       null,
      estoque:    'estoque-de-carbono',
      fluxo:      'fluxos-de-carbono',
    })
  })
})

describe('STATE_LOCATIVE', () => {
  it('places every state a territory of an enabled type names', () => {
    for (const type of TERRITORY_TYPES.filter((t) => t.id !== 'bioma')) {
      for (const feature of listFeicoes(type.recorteId)) {
        for (const uf of feature.context?.split('/') ?? []) expect(STATE_LOCATIVE[uf], `${type.id} ${uf}`).toBeTruthy()
      }
    }
  })

  it('has the nine states the subtitle of the biome counts', () => {
    // The bioma's band subtitle (TERRITORY_SCRIPT.band.biome): "A Caatinga inteira, em nove estados."
    expect(listFeicoes('estados')).toHaveLength(9)
    expect(Object.keys(STATE_LOCATIVE)).toHaveLength(9)
  })
})

describe('TERRITORY_TYPES', () => {
  it('points every type at a vector layer', () => {
    expect(TERRITORY_TYPES.map((t) => t.id)).toEqual([
      'bioma', 'estado', 'municipio', 'terra_indigena', 'territorio_quilombola', 'assentamento',
    ])
    for (const type of TERRITORY_TYPES) {
      expect(layers.find((l) => l.id === type.recorteId)?.type).toBe('vector')
    }
  })

  // The RIFF/WEBP signature, the first chunk and the frame size, as
  // tests/lib/sobrePhotos.test.ts reads them: a simple lossy 'VP8 ' file has
  // no room for EXIF, so no phone metadata (GPS included) rides along.
  it('gives every type its card\'s photo at 2x the 405x202 frame (Figma 19254:37356), without metadata', () => {
    for (const type of TERRITORY_TYPES) {
      const buf = readFileSync(path.join(process.cwd(), 'public', type.image))
      expect(type.image, type.id).toMatch(/^\/images\/territorios\/[a-z-]+\.webp$/)
      expect({
        format: `${buf.toString('ascii', 0, 4)}/${buf.toString('ascii', 8, 16)}`,
        width:  buf.readUInt16LE(26) & 0x3fff,
        height: buf.readUInt16LE(28) & 0x3fff,
      }, type.id).toEqual({ format: 'RIFF/WEBPVP8 ', width: 811, height: 404 })
    }
  })

  // IBGE's list classifies the whole municipality, so scripts/build-recortes.py
  // keeps the municipalities whole and clips every other recorte.
  it('keeps only the municipalities whole past the biome edge', () => {
    expect(TERRITORY_TYPES.filter((t) => !clippedToBiome(t)).map((t) => t.id)).toEqual(['municipio'])
  })
})

describe('CHOOSER', () => {
  it('never prints a zero distance for a territory the location is not in', () => {
    expect(CHOOSER.distance(0.04)).toBe('a menos de 0,1 km')
    expect(CHOOSER.distance(0.1)).toBe('a 0,1 km')
    expect(CHOOSER.distance(12.4)).toBe('a 12 km')
  })

  it('says "na Caatinga" only of an area clipped to the biome', () => {
    expect(CHOOSER.confirmDetail('Assentamento', 'PB', '52 km²')).toBe('Assentamento, PB, 52 km² na Caatinga')
    expect(CHOOSER.confirmDetail('Município', 'BA', '2.455 km²', true)).toBe('Município, BA, 2.455 km²')
  })

  it('has a lead for overlapping territories on every type the chooser opens', () => {
    for (const type of TERRITORY_TYPES.filter((t) => t.id !== 'bioma')) {
      expect(CHOOSER.overlapLead[type.id]).toBeTruthy()
    }
  })
})
