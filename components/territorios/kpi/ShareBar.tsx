// The share of the territory inside the biome as a bar, with its legend under
// it (Figma 19591:12020): "93% Dentro da Caatinga · analisada", "7% Fora da
// Caatinga · não analisada". The bar is drawn for the eye; the legend says
// the same in words, so the bar is hidden from assistive tech.
//
// "analisada" marks the part the next tabs measure. A partial territory leaves
// its outside part unmeasured; a municipality is measured whole, past the
// biome edge (`partial` false), so where part of it lies outside neither part
// is marked; one wholly inside reads "analisada", as Campina Grande does.

import '@/app/territorios-kpi.css'
import { SHARE_OUTSIDE_COLOR } from '@/config/territorios/palette'
import { TERRITORY_SCRIPT } from '@/config/territorios/storyScript'
import { numero } from '@/lib/mapa/format'
import { formatPercent, printedValue } from '@/lib/territorios/storyValues'

export interface ShareBarProps {
  /** Percent (0..100) of the territory inside the biome. */
  insidePct: number
  /** The inside part's color, the tab's. */
  color:     string
  /** Whether the part outside is left out of the analysis (isPartial). */
  partial:   boolean
}

export default function ShareBar({ insidePct, color, partial }: ShareBarProps) {
  const s = TERRITORY_SCRIPT.share
  const inside = Math.min(100, Math.max(0, insidePct))
  const whole = formatPercent(inside) === formatPercent(100)
  // From the printed share, so the two printed parts add up to 100%; whole,
  // it prints as whole ("7%" beside "93%", where formatPercent says "7,0%").
  const outside = 100 - printedValue(inside)
  const outsideText = Number.isInteger(outside) ? `${numero(outside, 0)}%` : formatPercent(outside)
  const insideLabel = partial || whole ? s.analysed(s.inside) : s.inside
  const outsideLabel = partial ? s.notAnalysed(s.outside) : s.outside

  return (
    <div className="territorios-kpi-partes">
      <div className="territorios-kpi-barra" aria-hidden="true">
        <span className="territorios-kpi-barra-dentro" style={{ width: `${inside}%`, background: color }} />
      </div>
      <ul className="territorios-kpi-partes-lista">
        <li className="territorios-kpi-parte">
          <span className="territorios-kpi-parte-valor">{formatPercent(inside)}</span>
          <span>{insideLabel}</span>
          <span className="territorios-kpi-amostra" style={{ background: color }} />
        </li>
        {!whole && (
          <li className="territorios-kpi-parte">
            <span className="territorios-kpi-parte-valor">{outsideText}</span>
            <span>{outsideLabel}</span>
            <span className="territorios-kpi-amostra" style={{ background: SHARE_OUTSIDE_COLOR }} />
          </li>
        )}
      </ul>
    </div>
  )
}
