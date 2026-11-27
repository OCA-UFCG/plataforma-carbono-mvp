import { describe, expect, it } from 'vitest'
import { countCommunitiesIn } from '@/lib/territorios/communities'
import type { PolygonalGeometry } from '@/lib/territorios/interiorPoint'

/** A square of `size` degrees from its south-west corner. */
function square(lon: number, lat: number, size: number): PolygonalGeometry {
  return {
    type: 'Polygon',
    coordinates: [[[lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat]]],
  }
}

const TERRITORY = square(0, 0, 10)

describe('countCommunitiesIn', () => {
  it('counts the communities whose interior point lies inside the territory', () => {
    expect(countCommunitiesIn(TERRITORY, {
      indigenous: [square(20, 20, 2)],
      quilombola: [square(1, 1, 1)],
      settlement: [square(1, 1, 2), square(5, 5, 2), square(30, 0, 2)],
    })).toEqual({ indigenous: 0, quilombola: 1, settlement: 2 })
  })

  it('places a community that crosses the edge by its interior point alone', () => {
    // Overlaps the territory from 9 to 10 degrees, but its centre lies at 11.
    const crossing = square(9, 2, 4)
    // Overlaps it from 7 to 10, its centre at 9 inside.
    const mostlyIn = square(7, 2, 4)
    expect(countCommunitiesIn(TERRITORY, { indigenous: [crossing, mostlyIn], quilombola: [], settlement: [] }))
      .toEqual({ indigenous: 1, quilombola: 0, settlement: 0 })
  })

  it('looks in every part of a multipart territory', () => {
    const twoParts: PolygonalGeometry = {
      type: 'MultiPolygon',
      coordinates: [TERRITORY.coordinates, square(50, 50, 2).coordinates],
    }
    expect(countCommunitiesIn(twoParts, { indigenous: [], quilombola: [square(50.5, 50.5, 1)], settlement: [] }))
      .toEqual({ indigenous: 0, quilombola: 1, settlement: 0 })
  })
})
