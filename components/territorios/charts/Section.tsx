// A chart of the redesigned tabs under its question and the line that says
// how to read it (Figma 19591:12116, "Como esse ano é classificado?"). The
// Estoque and Fluxo tabs set their pairs of cards under one too (StepContent).

import type { ReactNode } from 'react'
import '@/app/territorios-graficos.css'

export default function Section({ title, text, level, className, headingId, children }: {
  title:      string
  text:       string
  level:      4 | 5
  className?: string
  /** For a chart that names itself by its question. */
  headingId?: string
  children:   ReactNode
}) {
  const Heading = level === 4 ? 'h4' : 'h5'
  return (
    <div className={className ? `tg-section ${className}` : 'tg-section'}>
      <div className="tg-section-head">
        <Heading id={headingId} className="tg-section-title">{title}</Heading>
        <p className="tg-section-text">{text}</p>
      </div>
      {children}
    </div>
  )
}
