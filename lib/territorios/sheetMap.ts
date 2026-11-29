// The map of an A4 sheet (spec, "Calls made by the plan" 6; Figma
// 19591:15361–16024): the territory's outline drawn as an SVG path, and the
// scale bar under it. Pure functions; components/territorios/sheets/OutlineMap.tsx
// draws them.

import { polygonsOf, type PolygonalGeometry } from '@/lib/territorios/interiorPoint'

/** Kilometres in a degree of latitude, on the mean Earth radius (IUGG, 6,371.0088 km). */
const KM_PER_DEGREE = (6371.0088 * Math.PI) / 180

/** A vertex closer than this to the last one kept adds nothing at the sheet's size. */
const MIN_STEP_PX = 0.5

/** The share of the map's width a scale bar may take. */
const SCALE_MAX_SHARE = 0.4

const round1 = (n: number) => Math.round(n * 10) / 10

/**
 * The outline as an SVG path fitted to `box`, centred, north up:
 * equirectangular, longitudes narrowed by the cosine of the middle latitude,
 * so the shape keeps its proportions at the territory's latitude. `kmPerPx`
 * is the scale the fit gives, for the scale bar; a geometry without points
 * draws nothing, with a scale of 0.
 */
export function outlinePath(geometry: PolygonalGeometry, box: { width: number; height: number }): { d: string; kmPerPx: number } {
  const rings = polygonsOf(geometry).flat().filter((ring) => Array.isArray(ring) && ring.length > 0)
  let [minLon, minLat, maxLon, maxLat] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }
  }
  if (!Number.isFinite(minLon) || !Number.isFinite(minLat)) return { d: '', kmPerPx: 0 }

  const cos = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180)
  const spanX = (maxLon - minLon) * cos
  const spanY = maxLat - minLat
  // Pixels per degree of latitude; a point or a line fits by its one extent.
  const scale = Math.min(spanX > 0 ? box.width / spanX : Infinity, spanY > 0 ? box.height / spanY : Infinity)
  if (!Number.isFinite(scale) || scale <= 0) return { d: '', kmPerPx: 0 }

  const offsetX = (box.width - spanX * scale) / 2
  const offsetY = (box.height - spanY * scale) / 2
  const parts: string[] = []
  for (const ring of rings) {
    const points: string[] = []
    let lastX = NaN
    let lastY = NaN
    for (let i = 0; i < ring.length; i++) {
      const [lon, lat] = ring[i]
      const x = offsetX + (lon - minLon) * cos * scale
      const y = offsetY + (maxLat - lat) * scale
      // The first and the last vertex always stay, so every ring closes where it began.
      if (i > 0 && i < ring.length - 1 && Math.hypot(x - lastX, y - lastY) < MIN_STEP_PX) continue
      lastX = x
      lastY = y
      points.push(`${round1(x)} ${round1(y)}`)
    }
    parts.push(`M${points.join('L')}Z`)
  }
  return { d: parts.join(''), kmPerPx: KM_PER_DEGREE / scale }
}

/**
 * The scale bar of a map `widthPx` wide at `kmPerPx`: `preferredKm` (100 km
 * on a state, 10 km on a municipality, as the frames draw them) while it
 * stays under 40% of the width, else the largest 1, 2 or 5 times a power of
 * ten that does. Null without a scale.
 */
export function scaleBar(kmPerPx: number, preferredKm: number | null, widthPx: number): { km: number; px: number } | null {
  if (!Number.isFinite(kmPerPx) || kmPerPx <= 0) return null
  const maxKm = widthPx * SCALE_MAX_SHARE * kmPerPx
  if (preferredKm !== null && preferredKm <= maxKm) return { km: preferredKm, px: preferredKm / kmPerPx }

  const power = 10 ** Math.floor(Math.log10(maxKm))
  const step = [5, 2, 1].find((m) => m * power <= maxKm) ?? 1
  // 0.2 and 0.05 kept as written, not as 0.20000000000000004.
  const km = Number((step * power).toPrecision(1))
  return { km, px: km / kmPerPx }
}
