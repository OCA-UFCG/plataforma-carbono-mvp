'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons exported from Figma */
import '@/app/territorios-relatorio.css'
import { UI_ICONS } from '@/config/territorios/icons'
import { UI } from '@/config/territorios/storyScript'

export interface PanelNavProps {
  /** The way back, named by where it leads: the previous tab, or the screen before the report. */
  back:   { label: string; onClick: () => void }
  /**
   * The way on, named by where it leads, and by the question it opens on;
   * disabled while onClick is null. Left out on the last tab.
   */
  next?:  { label: string; detail?: string; onClick: (() => void) | null }
}

/**
 * The buttons at the foot of the chooser's column (Figma 19254:37407): back to
 * the previous screen on the left, on to the next one on the right, each named
 * by its screen. The report's buttons between tabs are TabNav, below.
 */
export default function PanelNav({ back, next }: PanelNavProps) {
  return (
    <div className="territorios-painel-nav territorios-no-print">
      <button type="button" className="territorios-navegar territorios-navegar--voltar" onClick={back.onClick}>
        <img src={UI_ICONS.back} alt="" width={16} height={16} />
        {back.label}
      </button>
      {next && (
        <button
          type="button"
          className="territorios-navegar"
          disabled={next.onClick === null}
          onClick={next.onClick ?? undefined}
        >
          {next.label}
          <img src={next.onClick ? UI_ICONS.next : UI_ICONS.nextDisabled} alt="" width={16} height={16} />
        </button>
      )}
    </div>
  )
}

/**
 * The report's buttons between tabs (Figma 19591:11979; spec, "Band, tabs,
 * navigation"), stuck to the foot of the content column: each names the tab it
 * leads to, with "Anterior" and "Próxima" read before the name and the next
 * tab's question under it, in a grid of 1fr and 1.8fr. The last tab has only
 * the way back.
 */
export function TabNav({ back, next }: PanelNavProps) {
  return (
    <div className="territorios-abas-nav territorios-no-print">
      <button type="button" className="territorios-aba-botao" onClick={back.onClick}>
        <img src={UI_ICONS.previousTab} alt="" width={20} height={20} />
        <span className="territorios-aba-botao-textos">
          <span className="territorios-aba-botao-rotulo">
            <span className="territorios-sr">{UI.previousTab}</span>{back.label}
          </span>
        </span>
      </button>
      {next && (
        <button
          type="button"
          className="territorios-aba-botao"
          disabled={next.onClick === null}
          onClick={next.onClick ?? undefined}
        >
          <span className="territorios-aba-botao-textos">
            <span className="territorios-aba-botao-rotulo">
              <span className="territorios-sr">{UI.nextTab}</span>{next.label}
            </span>
            {next.detail && <span className="territorios-aba-botao-pergunta">{next.detail}</span>}
          </span>
          <img src={UI_ICONS.nextTab} alt="" width={20} height={20} />
        </button>
      )}
    </div>
  )
}
