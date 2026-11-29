import { describe, expect, it } from 'vitest'
import { outlinePath, scaleBar } from '@/lib/territorios/sheetMap'
import type { PolygonalGeometry } from '@/lib/territorios/interiorPoint'

/** A closed square ring of `size` degrees from its south-west corner. */
function square(lon: number, lat: number, size: number): [number, number][] {
  return [[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]
}

/** The extent of every point of a path. */
function bounds(d: string) {
  const numbers = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
  const xs = numbers.filter((_, i) => i % 2 === 0)
  const ys = numbers.filter((_, i) => i % 2 === 1)
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) }
}

describe('outlinePath', () => {
  // A 1° square around Paraíba's latitude: a degree of longitude there is
  // cos(6.5°) of a degree of latitude, so the square draws a little narrower
  // than tall.
  const geometry: PolygonalGeometry = { type: 'Polygon', coordinates: [square(-37, -7, 1)] }

  it('fits a 1° square to the height of a wide box, centred, keeping its aspect', () => {
    const { d, kmPerPx } = outlinePath(geometry, { width: 300, height: 100 })
    const b = bounds(d)
    expect(b.minY).toBeCloseTo(0, 0)
    expect(b.maxY).toBeCloseTo(100, 0)
    const width = b.maxX - b.minX
    expect(width / (b.maxY - b.minY)).toBeCloseTo(Math.cos((6.5 * Math.PI) / 180), 2)
    // Centred across the box.
    expect(b.minX).toBeCloseTo((300 - width) / 2, 0)
    // A degree of latitude, about 111 km, over 100 px.
    expect(kmPerPx).toBeCloseTo(1.112, 2)
  })

  it('fits it to the width of a tall box', () => {
    const { d } = outlinePath(geometry, { width: 100, height: 300 })
    const b = bounds(d)
    expect(b.minX).toBeCloseTo(0, 0)
    expect(b.maxX).toBeCloseTo(100, 0)
    expect(b.maxY - b.minY).toBeLessThanOrEqual(300)
  })

  it('puts north at the top', () => {
    // A triangle with its apex to the north.
    const triangle: PolygonalGeometry = { type: 'Polygon', coordinates: [[[-37, -7], [-36, -7], [-36.5, -6], [-37, -7]]] }
    const points = [...outlinePath(triangle, { width: 100, height: 100 }).d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)]
      .map((m) => ({ x: Number(m[1]), y: Number(m[2]) }))
    const apex = points.find((p) => Math.abs(p.x - 50) < 1)
    expect(apex?.y).toBeCloseTo(0, 0)
  })

  it('draws every part of a multipolygon, each ring closed', () => {
    const parts: PolygonalGeometry = { type: 'MultiPolygon', coordinates: [[square(-37, -7, 1)], [[...square(-35, -7, 0.5)]]] }
    const { d } = outlinePath(parts, { width: 200, height: 100 })
    expect(d.match(/M/g)).toHaveLength(2)
    expect(d.match(/Z/g)).toHaveLength(2)
  })

  it('draws nothing and no scale for a geometry without points', () => {
    expect(outlinePath({ type: 'Polygon', coordinates: [] }, { width: 100, height: 100 })).toEqual({ d: '', kmPerPx: 0 })
  })
})

describe('scaleBar', () => {
  it('measures 100 km on a state', () => {
    expect(scaleBar(1.5, 100, 534)).toEqual({ km: 100, px: 100 / 1.5 })
  })

  it('measures 10 km on a municipality', () => {
    expect(scaleBar(0.1, 10, 534)).toEqual({ km: 10, px: 100 })
  })

  it('takes the largest 1, 2 or 5 times a power of ten under 40% of the width otherwise', () => {
    // The whole biome: 534 px hold about 2.350 km, 40% of it 940 km.
    expect(scaleBar(4.4, null, 534)).toEqual({ km: 500, px: 500 / 4.4 })
    expect(scaleBar(1, null, 534)).toEqual({ km: 200, px: 200 })
    expect(scaleBar(0.01, null, 534)).toEqual({ km: 2, px: 200 })
  })

  it('shortens a preferred bar wider than 40% of the map, as on a small municipality', () => {
    expect(scaleBar(0.02, 10, 534)).toEqual({ km: 2, px: 100 })
  })

  it('draws no bar without a scale', () => {
    expect(scaleBar(0, 100, 534)).toBeNull()
    expect(scaleBar(Number.NaN, null, 534)).toBeNull()
  })
})
