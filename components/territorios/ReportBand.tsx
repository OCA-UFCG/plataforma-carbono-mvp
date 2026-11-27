import type { ReactNode, Ref } from 'react'
import '@/app/territorios-relatorio.css'

export interface ReportBandProps {
  title:      string
  /** Takes the focus after a change of screen. */
  headingRef: Ref<HTMLHeadingElement>
  /** Over the title; only the report has one. */
  eyebrow?:   string
  /** Under the title; only the report has one. */
  subtitle?:  string
  /** A paragraph under the title; only the gallery has one. */
  lead?:      string
  /** The badges and buttons on its right; none on the gallery. */
  children?:  ReactNode
}

/**
 * The section's title band, which stays while the body below it changes. With
 * actions, the titles and the actions share one row, aligned on their bottom
 * edge. The report heads its territory's name with the eyebrow "Território"
 * and says under it what part of the Caatinga it covers (Figma 19591:12020).
 */
export default function ReportBand({ title, headingRef, eyebrow, subtitle, lead, children }: ReportBandProps) {
  const className = children
    ? 'territorios-secao-faixa territorios-secao-faixa--acoes territorios-no-print'
    : 'territorios-secao-faixa territorios-no-print'
  return (
    <div className={className}>
      <div className="container territorios-secao-faixa-conteudo">
        <div className="territorios-secao-titulos">
          {eyebrow && <p className="territorios-secao-sobretitulo">{eyebrow}</p>}
          <h2 id="territorios-secao-titulo" ref={headingRef} tabIndex={-1} className="territorios-secao-titulo text-h2">
            {title}
          </h2>
          {subtitle && <p className="territorios-secao-subtitulo">{subtitle}</p>}
        </div>
        {lead && <p className="territorios-secao-lead text-body">{lead}</p>}
        {children}
      </div>
    </div>
  )
}
