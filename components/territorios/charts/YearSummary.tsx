// The year selected on a year-by-year chart, in the card above it (Figma
// 19591:12116, "1985 Chuvoso 1.618 mm …"): the year, its class, its value and
// how it compares, and a note at the right end while the year is the chart's
// default ("Ano mais chuvoso", uppercase on screen). A chart of several
// regions gives one SummaryEntry each in place of the value (Figma
// 19591:12316, "2025 57% Paraíba — 63% Caatinga —").
//
// Plain text, not a live region: a keyboard user hears each year's own label
// as the selection moves, and the card would repeat it.

import type { ReactNode } from 'react'
import '@/app/territorios-graficos.css'

export interface YearSummaryProps {
  year:      number
  /** A ClassTag beside the year. */
  tag?:      ReactNode
  /** "1.618 mm", "1,3%", or "sem dado"; left out where entries give the values. */
  value?:    string
  /** "106% acima da média histórica da Paraíba"; left out when empty. */
  text?:     string
  /** After the year: a SummaryEntry per region. */
  children?: ReactNode
  /** At the right end: "Ano mais chuvoso". */
  note?:     string
  /** The value's color; the page ink when left out. */
  color?:    string
}

/** A region's value, its name and the key of its line: "57% Paraíba —". */
export function SummaryEntry({ value, name, children }: { value: string; name: string; children?: ReactNode }) {
  return (
    <p className="tg-summary-entry">
      <span className="tg-summary-value">{value}</span>
      <span className="tg-summary-name">{name}</span>
      {children}
    </p>
  )
}

export default function YearSummary({ year, tag, value, text, children, note, color }: YearSummaryProps) {
  return (
    <div className="tg-summary">
      <p className="tg-summary-year tg-num">{year}</p>
      {tag}
      {value && <p className="tg-summary-value" style={color ? { color } : undefined}>{value}</p>}
      {text && <p className="tg-summary-text">{text}</p>}
      {children}
      {note && <p className="tg-summary-note">{note}</p>}
    </div>
  )
}
