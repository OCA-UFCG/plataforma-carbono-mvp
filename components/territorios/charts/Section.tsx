// A chart of the redesigned tabs under its question and the line that says
// how to read it (Figma 19591:12116, "Como esse ano é classificado?"). The
// Estoque and Fluxo tabs set their pairs of cards under one too (StepContent).

import type { ReactNode } from 'react'
import '@/app/territorios-graficos.css'

export default function Section({ title, text, className, headingId, children }: {
  title:      string
  text:       string
  className?: string
  /** For a chart that names itself by its question. */
  headingId?: string
  children:   ReactNode
}) {
  // Under the tab's title, an h3 on the screen and on the A4 sheet.
  return (
    <div className={className ? `tg-section ${className}` : 'tg-section'}>
      <div className="tg-section-head">
        <h4 id={headingId} className="tg-section-title">{title}</h4>
        <p className="tg-section-text">{text}</p>
      </div>
      {children}
    </div>
  )
}
