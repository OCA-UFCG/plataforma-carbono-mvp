// A figure of the Territórios report in its card (Figma 19591:11849, "Card KPI
// grande" and "Card KPI médio"): an uppercase label, the number with its unit
// beside it, and a caption. Every tab builds its cards on this one.
//
// The number is read in words ("93 por cento"); the digits and the unit, which
// a screen reader would spell as symbols, are hidden from it.

import type { ReactNode } from 'react'
import '@/app/territorios-kpi.css'
import { spokenValue } from '@/lib/territorios/spoken'

export interface KpiCardProps {
  /**
   * Large: number 56 with unit 28; medium: 36 with 20, three in a row; hero:
   * 66 with 30, a tab's one figure across the column (the Chuva and Fluxo
   * frames, 19591:12116 and 19591:12828).
   */
  size:     'hero' | 'large' | 'medium'
  /** Uppercase on screen, by CSS. */
  label:    string
  /** Formatted pt-BR: "93", "52.361", "2,7". */
  value:    string
  /** Beside the number: "%", "km²", "mm", "milhões", "t/ha". */
  unit?:    string
  caption?: string
  /** The number's color, the tab's or a class's. */
  color:    string
  /** Top right, beside the label: a ClassTag. */
  tag?:     ReactNode
}

export default function KpiCard({ size, label, value, unit, caption, color, tag }: KpiCardProps) {
  const labelText = <p className="territorios-kpi-rotulo">{label}</p>
  return (
    <div className={`territorios-kpi territorios-kpi--${size}`}>
      {tag ? <div className="territorios-kpi-topo">{labelText}{tag}</div> : labelText}
      <p className="territorios-kpi-numero" style={{ color }} role="img" aria-label={spokenValue(value, unit)}>
        <span className="territorios-kpi-valor" aria-hidden="true">{value}</span>
        {unit && <span className="territorios-kpi-unidade" aria-hidden="true">{unit}</span>}
      </p>
      {caption && <p className="territorios-kpi-legenda">{caption}</p>}
    </div>
  )
}
