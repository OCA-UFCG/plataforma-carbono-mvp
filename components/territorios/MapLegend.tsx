'use client'

import { useState } from 'react'
import type { Legend } from '@/lib/territorios/mapStyle'

/** A value placed on a ramp legend, with the words that say what it is. */
export interface LegendMarker {
  value: number
  label: string
}

export interface MapLegendProps {
  legend:  Legend
  /** On a ramp, a tick at the value and its label under the ramp; ignored on a class legend. */
  marker?: LegendMarker | null
}

/** Where a value falls along a ramp, in percent of its width, kept on the ramp; null when it cannot be placed. */
function markerPosition(value: number, min: number, max: number): number | null {
  if (!Number.isFinite(value) || !(max > min)) return null
  const share = (value - min) / (max - min)
  return Math.round(Math.min(1, Math.max(0, share)) * 10_000) / 100
}

/**
 * The map's legend (Figma "Legenda do mapa", 19591:12106 and its siblings): a
 * card at the bottom left of the map with the classes the map paints, or the
 * ramp of its colors. Always open on a computer; below 860 px it folds into a
 * "Legenda" button (territorios-mapa.css), which a computer never shows.
 */
export default function MapLegend({ legend, marker }: MapLegendProps) {
  const [open, setOpen] = useState(true)
  const classes = ['territorios-mapa-legenda']
  if (legend.kind === 'ramp') classes.push('territorios-mapa-legenda--rampa')
  if (!open) classes.push('territorios-mapa-legenda--fechada')

  return (
    <div className={classes.join(' ')}>
      <button
        type="button"
        className="territorios-mapa-legenda-botao"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Legenda
      </button>
      <div className="territorios-mapa-legenda-corpo">
        {legend.kind === 'classes' ? (
          <ul className="territorios-mapa-classes">
            {legend.items.map((item) => (
              <li key={item.label}>
                <span className="territorios-mapa-cor" style={{ background: item.color }} />
                {item.label}
              </li>
            ))}
          </ul>
        ) : (
          <RampLegend legend={legend} marker={marker} />
        )}
      </div>
    </div>
  )
}

function RampLegend({ legend, marker }: { legend: Extract<Legend, { kind: 'ramp' }>; marker?: LegendMarker | null }) {
  const position = marker ? markerPosition(marker.value, legend.minValue, legend.maxValue) : null

  return (
    <>
      <p className="territorios-mapa-rampa-titulo">{legend.title}</p>
      <span
        className="territorios-mapa-rampa"
        style={{ background: `linear-gradient(to right, ${legend.palette.join(', ')})` }}
      >
        {position !== null && <span className="territorios-mapa-traco" style={{ left: `${position}%` }} />}
      </span>
      <span className="territorios-mapa-rampa-extremos">
        <span>{legend.min}</span>
        <span>{legend.max}</span>
      </span>
      {marker && <p className="territorios-mapa-traco-rotulo">{marker.label}</p>}
    </>
  )
}
