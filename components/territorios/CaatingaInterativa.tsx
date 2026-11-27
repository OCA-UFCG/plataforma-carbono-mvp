'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import '@/app/territorios-relatorio.css'
import { useStoryScript } from './StoryScriptContext'
import { UI_ICONS } from '@/config/territorios/icons'
import { GLOSSARY_SLUGS } from '@/config/territorios/story'
import { UI } from '@/config/territorios/storyScript'
import type { TerritoryNames } from '@/lib/territorios/territoryNames'
import type { StepId } from '@/types/territorios'

export interface CaatingaInterativaProps {
  step:  StepId
  names: TerritoryNames
}

/**
 * The box that closes every tab (Figma 19591:12088; spec, "Content column"):
 * why the theme matters, the glossary term behind it and a button opening
 * that term in the Glossário, then the source of the tab's data.
 */
export default function CaatingaInterativa({ step, names }: CaatingaInterativaProps) {
  const script = useStoryScript()
  const drawer = script.drawer[step]
  const slug = GLOSSARY_SLUGS[step]

  return (
    <div className="territorios-interativa-bloco">
      <aside className="territorios-interativa">
        <p className="territorios-interativa-rotulo">
          <img src={UI_ICONS.leaf} alt="" width={18} height={18} />
          {UI.interactive}
        </p>
        <h4 className="territorios-interativa-pergunta">{drawer.title}</h4>
        <p className="territorios-interativa-texto">{script.drawerText(step, names)}</p>
        <div className="territorios-interativa-termo">
          <p className="territorios-interativa-termo-titulo">{drawer.termTitle}</p>
          <p className="territorios-interativa-termo-texto">{drawer.termText}</p>
        </div>
        {/* A new tab keeps the report open; the Glossário lives in another
            root layout, so a plain link. A tab whose term the Glossário lacks
            yet opens it on its first term. */}
        <a
          className="territorios-interativa-botao"
          href={slug ? `/glossario?termo=${slug}` : '/glossario'}
          target="_blank"
          rel="noopener"
        >
          {`${drawer.button} `}
          <span className="territorios-sr">{UI.interactiveNewTab}</span>
          <img src={UI_ICONS.externalLink} alt="" width={16} height={16} />
        </a>
      </aside>
      <p className="territorios-fonte">{`${UI.sourceLabel} ${drawer.source}`}</p>
    </div>
  )
}
