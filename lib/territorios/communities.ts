// The indigenous lands, quilombola territories and settlements inside a
// territory, for the Território tab's counters (spec, "Calls made by the plan"
// 5). A community counts where its interior point lies, so one that crosses a
// border counts on one side only, the same side for every reader.
//
// Interior points are computed once per process; counting a territory then
// costs a bbox check per community and a point-in-polygon test for those
// inside the territory's bbox, once per territory.

import 'server-only'

import { getFeicao, listFeicoes } from '@/lib/mapa/recorteRegistry'
import { containsPoint } from '@/lib/territorios/geometry'
import { interiorPoint, type PolygonalGeometry } from '@/lib/territorios/interiorPoint'
import type { Communities } from '@/types/territorios'

type Kind = keyof Communities
type Point = { lon: number; lat: number }

/** The recorte each kind of community is read from (config/mapa/layers.json). */
const RECORTES: Record<Kind, string> = {
  indigenous: 'terras_indigenas',
  quilombola: 'quilombolas',
  settlement: 'assentamentos',
}

const KINDS = Object.keys(RECORTES) as Kind[]

function interiorPoints(geometries: readonly PolygonalGeometry[]): Point[] {
  return geometries.flatMap((geometry) => {
    try {
      return [interiorPoint(geometry)]
    } catch {
      // A feature without an outer ring has no inside to count.
      return []
    }
  })
}

function countPoints(territory: PolygonalGeometry, points: Record<Kind, readonly Point[]>): Communities {
  const inside = (kind: Kind) => points[kind].filter(({ lon, lat }) => containsPoint(territory, lon, lat)).length
  return { indigenous: inside('indigenous'), quilombola: inside('quilombola'), settlement: inside('settlement') }
}

let cachedPoints: Record<Kind, Point[]> | undefined

function communityPoints(): Record<Kind, Point[]> {
  if (cachedPoints) return cachedPoints
  const geometriesOf = (recorteId: string) =>
    listFeicoes(recorteId).flatMap(({ id }) => {
      const feicao = getFeicao(recorteId, id)
      return feicao ? [feicao.geometry] : []
    })
  const points = {} as Record<Kind, Point[]>
  for (const kind of KINDS) points[kind] = interiorPoints(geometriesOf(RECORTES[kind]))
  cachedPoints = points
  return points
}

// By the registry's geometry object, which lives as long as the process: Bahia
// takes some 40 ms to count, and its count cannot change before the files do.
const countsByGeometry = new WeakMap<PolygonalGeometry, Communities>()

/** The communities of each kind inside the territory's geometry. */
export function countCommunities(geometry: PolygonalGeometry): Communities {
  let counts = countsByGeometry.get(geometry)
  if (!counts) {
    counts = countPoints(geometry, communityPoints())
    countsByGeometry.set(geometry, counts)
  }
  return counts
}

/**
 * Every community of the files: scripts/build-recortes.py clips each of them
 * to the biome, so the biome holds them all. Counted by interior point
 * against the biome's simplified outline instead, a settlement on its edge
 * fell outside.
 */
export function biomeCommunities(): Communities {
  return {
    indigenous: listFeicoes(RECORTES.indigenous).length,
    quilombola: listFeicoes(RECORTES.quilombola).length,
    settlement: listFeicoes(RECORTES.settlement).length,
  }
}

/** countCommunities over the communities given, for tests. */
export function countCommunitiesIn(
  geometry: PolygonalGeometry,
  communities: Record<Kind, readonly PolygonalGeometry[]>,
): Communities {
  return countPoints(geometry, {
    indigenous: interiorPoints(communities.indigenous),
    quilombola: interiorPoints(communities.quilombola),
    settlement: interiorPoints(communities.settlement),
  })
}
