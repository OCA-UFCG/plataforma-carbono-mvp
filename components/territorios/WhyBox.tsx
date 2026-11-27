/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import { UI_ICONS } from '@/config/territorios/icons'
import { UI, type LinkedText } from '@/config/territorios/storyScript'

export interface WhyBoxProps {
  title:  string
  text:   LinkedText
  source: string
  /** Glossário term the linked word opens; null opens the Glossário on its first term. */
  glossarySlug: string | null
}

/**
 * Under a theme's answer: why the theme matters for carbon, with one word
 * leading to its Glossário term, and where the data comes from.
 */
export default function WhyBox({ title, text, source, glossarySlug }: WhyBoxProps) {
  return (
    <aside className="territorios-porque">
      <img src={UI_ICONS.tree} alt="" width={24} height={24} />
      <div>
        <h4 className="territorios-porque-titulo">{title}</h4>
        <p className="territorios-porque-texto">
          {text.before}
          {text.term && (
            // A new tab keeps the report open; the Glossário lives in another
            // root layout, so a plain link.
            <a href={glossarySlug ? `/glossario?termo=${glossarySlug}` : '/glossario'} target="_blank" rel="noopener">
              {text.term}
              <img src={UI_ICONS.externalLink} alt={`(${UI.newTab})`} width={14} height={14} />
            </a>
          )}
          {text.after}
        </p>
        <p className="territorios-porque-fonte">
          <b>{UI.sourceLabel}</b> {source}
        </p>
      </div>
    </aside>
  )
}
