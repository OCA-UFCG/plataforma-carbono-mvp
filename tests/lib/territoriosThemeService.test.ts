import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ThemeComputation } from '@/lib/territorios/computeTheme'

const mocks = vi.hoisted(() => ({
  initGee: vi.fn(async () => {}),
  computeTheme: vi.fn<() => Promise<ThemeComputation>>(),
}))

vi.mock('@/lib/mapa/geeAuth', () => ({
  initGee: mocks.initGee,
  getEe: () => ({}),
}))
vi.mock('@/lib/territorios/computeTheme', () => ({
  computeTheme: mocks.computeTheme,
}))

import precomputedJson from '@/config/territorios/precomputed.json'
import { BIOMA_FEATURE_ID, BIOMA_RECORTE_ID } from '@/config/territorios/story'
import { listFeicoes } from '@/lib/mapa/recorteRegistry'
import {
  fireChart,
  fluxChart,
  landUseChart,
  rainChart,
  stockChart,
} from '@/lib/territorios/storyValues'
import { getTerritory, getTheme } from '@/lib/territorios/themeService'
import type { PrecomputedFile, ThemeData } from '@/types/territorios'

const rain: ThemeComputation = {
  status: 'available',
  origin: 'zonal',
  coarseScaleM: null,
  data: { theme: 'chuva', series: [{ date: '2024-01-01', value: 950 }] },
}

// The cache lives for the whole module, so each case asks for a theme no
// other case touches.
beforeEach(() => {
  vi.clearAllMocks()
  mocks.computeTheme.mockResolvedValue(rain)
})

describe('getTheme', () => {
  it('serves a precomputed biome theme without Earth Engine', async () => {
    const res = await getTheme(BIOMA_RECORTE_ID, BIOMA_FEATURE_ID, 'fogo')

    expect(res).toMatchObject({ status: 'available', origin: 'precomputed', coarseScaleM: 100 })
    expect(res.data?.theme).toBe('fogo')
    expect(mocks.computeTheme).not.toHaveBeenCalled()
    expect(mocks.initGee).not.toHaveBeenCalled()
  })

  it('computes a live theme once and serves the second call from the cache', async () => {
    const first = await getTheme('municipios', 'campina-grande', 'chuva')
    const second = await getTheme('municipios', 'campina-grande', 'chuva')

    expect(first).toMatchObject({ recorteId: 'municipios', featureId: 'campina-grande', theme: 'chuva', ...rain })
    expect(second).toEqual(first)
    expect(mocks.computeTheme).toHaveBeenCalledTimes(1)
  })

  it('does not cache an unavailable answer, so the next call computes again', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.computeTheme.mockRejectedValueOnce(new Error('ee.evaluate timed out after 65000ms'))

    const failed = await getTheme('municipios', 'campina-grande', 'estoque')
    const retried = await getTheme('municipios', 'campina-grande', 'estoque')

    expect(failed).toMatchObject({ status: 'unavailable', origin: null, data: null })
    expect(retried.status).toBe('available')
    expect(mocks.computeTheme).toHaveBeenCalledTimes(2)
    spy.mockRestore()
  })

  it('caches a no_pixels answer', async () => {
    mocks.computeTheme.mockResolvedValueOnce({ status: 'no_pixels', origin: 'point', coarseScaleM: null, data: null })

    const first = await getTheme('municipios', 'campina-grande', 'fluxo')
    const second = await getTheme('municipios', 'campina-grande', 'fluxo')

    expect(first.status).toBe('no_pixels')
    expect(second).toEqual(first)
    expect(mocks.computeTheme).toHaveBeenCalledTimes(1)
  })
})

describe('biome reference', () => {
  const themes = (precomputedJson as unknown as PrecomputedFile).entries[`${BIOMA_RECORTE_ID}|${BIOMA_FEATURE_ID}`].themes
  function biomeData<K extends keyof typeof themes>(theme: K) {
    return themes[theme]!.data as Extract<ThemeData, { theme: K }>
  }

  it('fills every value from the precomputed biome answers', () => {
    const { biome } = getTerritory('municipios', 'campina-grande')

    expect(biome.stockDensityTcHa).toBeCloseTo(55.10, 2)
    // Signed: the Caatinga removed more than it emitted.
    expect(biome.fluxPerForestHaMg).toBeCloseTo(-68.13, 2)
    expect(biome.nativeSharePct?.['1985']).toBeCloseTo(74.06, 2)
    expect(biome.nativeSharePct?.['2025']).toBeCloseTo(62.60, 2)
    expect(biome.fireBurnedSharePct).toBeCloseTo(12.04, 2)
    expect(biome.fireRecurrenceSharesPct?.never).toBeCloseTo(87.96, 2)
    expect(Object.values(biome.fireRecurrenceSharesPct ?? {}).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 10)
    expect(biome.fireAnnualMeanSharePct).toBeCloseTo(0.559, 3)
    expect(biome.rainMeanMm).toBeCloseTo(767.3, 1)
  })

  it('divides by the same bases as a territory: the biome read as a territory lands on its own reference', () => {
    const caatinga = getTerritory(BIOMA_RECORTE_ID, BIOMA_FEATURE_ID)

    const stock = stockChart(biomeData('estoque').report, caatinga)!
    expect(stock.density.here).toBe(stock.density.reference)

    const flux = fluxChart(biomeData('fluxo'), caatinga)!
    // The precomputed parcels add up to the balance, within what the 100 m reduction moves it.
    expect(flux.parcels!.emissions - flux.parcels!.removals).toBeCloseTo(biomeData('fluxo').totalMgCo2e, -7)
    expect(flux.perForestHa?.here).toBeCloseTo(flux.perForestHa!.reference!, 10)

    const landUse = landUseChart(biomeData('uso'), caatinga)!
    expect(landUse.here).toEqual(landUse.reference)

    const fire = fireChart(biomeData('fogo'), caatinga)!
    expect(fire.burnedShare.here).toBe(fire.burnedShare.reference)
    expect(fire.recurrence.here).toEqual(fire.recurrence.reference)
    expect(fire.years.reduce((total, y) => total + y.sharePct, 0) / fire.years.length).toBeCloseTo(fire.referenceMeanPct!, 12)

    const rain = rainChart(biomeData('chuva').series, caatinga)!
    expect(rain.mean.here).toBe(rain.mean.reference)
  })
})

describe('getTerritory communities', () => {
  const counts = (recorteId: string, featureId: string) => getTerritory(recorteId, featureId).communities

  it('counts the indigenous lands, quilombola territories and settlements inside a state, a municipality and the biome', () => {
    const cases: [string, string][] = [['estados', 'paraiba'], ['municipios', 'campina-grande'], [BIOMA_RECORTE_ID, BIOMA_FEATURE_ID]]
    for (const [recorteId, featureId] of cases) {
      const found = counts(recorteId, featureId)
      expect(found, `${recorteId}|${featureId}`).not.toBeNull()
      expect(Object.keys(found!).sort()).toEqual(['indigenous', 'quilombola', 'settlement'])
      for (const n of Object.values(found!)) {
        expect(Number.isInteger(n)).toBe(true)
        expect(n).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('finds at least as many in the biome as in one of its states', () => {
    const biome = counts(BIOMA_RECORTE_ID, BIOMA_FEATURE_ID)!
    const state = counts('estados', 'paraiba')!
    expect(biome.indigenous).toBeGreaterThanOrEqual(state.indigenous)
    expect(biome.quilombola).toBeGreaterThanOrEqual(state.quilombola)
    expect(biome.settlement).toBeGreaterThanOrEqual(state.settlement)
    expect(biome.settlement).toBeGreaterThan(0)
  })

  it('gives the biome every community of the files, which build-recortes.py clips to it', () => {
    // Counted by interior point against the biome's simplified outline, one
    // settlement on its edge (PA Engenho Santana) fell outside.
    expect(counts(BIOMA_RECORTE_ID, BIOMA_FEATURE_ID)).toEqual({
      indigenous: listFeicoes('terras_indigenas').length,
      quilombola: listFeicoes('quilombolas').length,
      settlement: listFeicoes('assentamentos').length,
    })
  })

  it('counts none inside an indigenous land, a quilombola territory or a settlement', () => {
    for (const recorteId of ['terras_indigenas', 'quilombolas', 'assentamentos']) {
      const [first] = listFeicoes(recorteId)
      expect(getTerritory(recorteId, first.id).communities, recorteId).toBeNull()
    }
  })
})
