// The map of an A4 sheet (spec, "Calls made by the plan" 6; Figma
// 19591:15361–16024, "Mapa"): the territory's real outline filled with the
// tab's color, the north arrow at the top right and the scale bar at the
// bottom left, on the map panel's grey. A land use sheet sets a year and its
// native vegetation over each of its two maps (19591:15586).
//
// A picture for the paper: the legend beside it and the figures around it
// say what it shows, so it is hidden from screen readers.

import type { ReactNode } from 'react'
import { SHEET_SCRIPT } from '@/config/territorios/storyScript'
import { outlinePath, scaleBar } from '@/lib/territorios/sheetMap'
import type { PolygonalGeometry } from '@/lib/territorios/interiorPoint'
import '@/app/territorios-folhas.css'

export interface OutlineMapProps {
  geometry:    PolygonalGeometry
  /** The map's box, in CSS pixels. */
  width:       number
  height:      number
  /** The tab's color. */
  color:       string
  /** 100 km on a state, 10 km on a municipality; null to take the bar that fits. */
  preferredKm: number | null
  /** Top left, over the map: a land use map's year and share. */
  children?:   ReactNode
}

/** Room around the outline for the arrow and the scale, as the frames leave it. */
const PADDING_X = 40
const PADDING_Y = 36

export default function OutlineMap({ geometry, width, height, color, preferredKm, children }: OutlineMapProps) {
  const inner = { width: width - 2 * PADDING_X, height: height - 2 * PADDING_Y }
  const { d, kmPerPx } = outlinePath(geometry, inner)
  const bar = scaleBar(kmPerPx, preferredKm, width)

  return (
    <div className="territorios-folha-mapa" style={{ width, height }}>
      <svg
        className="territorios-folha-mapa-forma"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
      >
        {/* evenodd: a hole cuts through whichever way its ring winds. */}
        <path d={d} transform={`translate(${PADDING_X} ${PADDING_Y})`} fill={color} fillRule="evenodd" />
      </svg>
      <span className="territorios-folha-norte" aria-hidden="true">{SHEET_SCRIPT.north}</span>
      {bar && (
        <span className="territorios-folha-escala" aria-hidden="true">
          <span className="territorios-folha-escala-barra" style={{ width: Math.round(bar.px) }} />
          {SHEET_SCRIPT.scale(bar.km)}
        </span>
      )}
      {children}
    </div>
  )
}
