// The territory's value as a fill on a track from 0 to `max`, with the
// Caatinga's as a marker on the same scale (Figma 19591:12828, "Quanto da área
// tem árvores?"). The territory is named above the bar and the Caatinga below
// it, so the two labels never collide, however close the values; each sits
// centred on its value, and stays inside the row near either end.

import { REFERENCE_COLOR } from '@/config/territorios/palette'
import type { Parts } from '@/lib/territorios/storyValues'
import { ChartFigure, centeredAt, cssVars, outlineOf, scalePct } from './ChartFigure'
import '@/app/territorios-graficos.css'

/** A region on the bar: its name, printed beside its figure, and its value. */
export interface ComparisonBarValue {
  name:  string
  value: number
}

export interface ComparisonBarProps {
  here:        ComparisonBarValue
  /** The Caatinga; null on the biome itself and without its value: no marker and no label. */
  reference:   ComparisonBarValue | null
  max:         number
  /** The figure as a label prints it, its unit apart: { value: "19", unit: "%" }. */
  format:      (n: number) => Parts
  /** The fill's, and its figure's. */
  color:       string
  description: string
}

function Label({ name, figure, color, pct }: { name: string; figure: Parts; color: string; pct: number }) {
  return (
    <div className="tg-cmp-label-row">
      <div className="tg-cmp-label-box" style={centeredAt(pct)}>
        <p className="tg-cmp-label">
          {name} <b className="tg-cmp-figure" style={{ color }}>{figure.value}</b>{figure.unit}
        </p>
      </div>
    </div>
  )
}

export default function ComparisonBar({ here, reference, max, format, color, description }: ComparisonBarProps) {
  const herePct = scalePct(here.value, max)
  const refPct = reference === null ? null : scalePct(reference.value, max)

  return (
    <ChartFigure description={description} className="tg-cmp">
      <Label name={here.name} figure={format(here.value)} color={color} pct={herePct} />
      <div className="tg-cmp-track">
        {herePct > 0 && (
          <div className="tg-cmp-fill" style={{ width: `${herePct}%`, background: color, boxShadow: outlineOf(color) }} />
        )}
        {refPct !== null && (
          <div className="tg-cmp-marker" style={{ ...cssVars({ '--at': `${refPct}%` }), background: REFERENCE_COLOR }} />
        )}
      </div>
      {reference !== null && refPct !== null && (
        <Label name={reference.name} figure={format(reference.value)} color={REFERENCE_COLOR} pct={refPct} />
      )}
    </ChartFigure>
  )
}
