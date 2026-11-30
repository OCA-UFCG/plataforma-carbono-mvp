// Two parcels of one balance as horizontal bars, one under the other, from
// the same start and on one scale: the larger runs the row. Each bar is named
// over it, its figure at the end of the same line.

import type { Parts } from '@/lib/territorios/storyValues'
import { ChartFigure, outlineOf, scalePct } from './ChartFigure'
import '@/app/territorios-graficos.css'

export interface PairBar {
  name:   string
  value:  number
  /** The figure as its label prints it, its unit apart: { value: "740 mil", unit: "toneladas" }. */
  figure: Parts
  /** The fill's, and its figure's. */
  color:  string
}

export interface PairBarsProps {
  bars:        [PairBar, PairBar]
  description: string
}

export default function PairBars({ bars, description }: PairBarsProps) {
  const max = Math.max(bars[0].value, bars[1].value)
  return (
    <ChartFigure description={description} className="tg-bars">
      {bars.map((bar) => (
        <div key={bar.name} className="tg-bars-row">
          <p className="tg-bars-label">
            {bar.name}
            <span className="tg-bars-value">
              <b className="tg-bars-figure" style={{ color: bar.color }}>{bar.figure.value}</b> {bar.figure.unit}
            </span>
          </p>
          <div
            className="tg-bars-fill"
            style={{ width: `${scalePct(bar.value, max)}%`, background: bar.color, boxShadow: outlineOf(bar.color) }}
          />
        </div>
      ))}
    </ChartFigure>
  )
}
