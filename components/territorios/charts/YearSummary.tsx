// The year selected on a year-by-year chart, in the card above it (Figma
// 19591:12116, "1985 Chuvoso 1.618 mm …"): the year, its class, its value and
// how it compares, and a note at the right end while the year is the chart's
// default ("Ano mais chuvoso", uppercase on screen).
//
// Plain text, not a live region: a keyboard user hears each bar's own label
// as the selection moves, and the card would repeat it.

import type { ReactNode } from 'react'
import '@/app/territorios-graficos.css'

export interface YearSummaryProps {
  year:   number
  /** A ClassTag beside the year. */
  tag?:   ReactNode
  /** "1.618 mm", "1,3%", or "sem dado". */
  value:  string
  /** "106% acima da média histórica da Paraíba"; left out when empty. */
  text:   string
  /** At the right end: "Ano mais chuvoso". */
  note?:  string
  /** The value's color; the page ink when left out. */
  color?: string
}

export default function YearSummary({ year, tag, value, text, note, color }: YearSummaryProps) {
  return (
    <div className="tg-summary">
      <p className="tg-summary-year tg-num">{year}</p>
      {tag}
      <p className="tg-summary-value" style={color ? { color } : undefined}>{value}</p>
      {text && <p className="tg-summary-text">{text}</p>}
      {note && <p className="tg-summary-note">{note}</p>}
    </div>
  )
}
