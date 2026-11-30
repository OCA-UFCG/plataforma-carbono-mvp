'use client'

import { useLayoutEffect, useRef } from 'react'
import StepContent from './StepContent'
import StepIcon from './StepIcon'
import { useStoryScript } from './StoryScriptContext'
import { STEP_COLORS } from '@/config/territorios/palette'
import { STEP_LABELS, type TerritoryType } from '@/config/territorios/story'
import { sectionId } from '@/lib/territorios/storyTabs'
import { territoryNames } from '@/lib/territorios/territoryNames'
import type { StepId, TerritoryPayload, ThemeResponse } from '@/types/territorios'

/** Where one theme's request stands, as the report's panels read it. */
export type ThemeLoad =
  | { kind: 'loading' }
  | { kind: 'ready'; response: ThemeResponse }
  | { kind: 'failed'; rateLimited: boolean }

export interface ThemeStepProps {
  step:      StepId
  territory: TerritoryPayload
  type:      TerritoryType
  /** Ignored on the territory step, which needs no theme request. */
  load:      ThemeLoad
  /** The session is gone: a retry would only fail again, and the banner says what to do. */
  expired:   boolean
  onRetry:   () => void
  /** The years the map's comparator draws on the land use tab, left and right, marked on its chart. */
  mapYears?: readonly [number, number]
}

/**
 * One tab of the report, beside the map: its name as its title with the
 * question under it (Figma 19591:12020), the answer, its charts each under
 * their own question, and the Caatinga Interativa box. The buttons to the
 * previous and next tabs stick to the foot of the content column under it
 * (TerritoriosApp).
 */
export default function ThemeStep({
  step, territory, type, load, expired, onRetry, mapYears,
}: ThemeStepProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const script = useStoryScript()
  const theme = step === 'territorio' ? null : load
  const response = theme?.kind === 'ready' ? theme.response : undefined

  // The chart that replaces "Carregando" pushes what follows it down, and a
  // focused control can leave the screen, or slip under what sticks at the
  // top of the screen or the foot of the column, with its focus ring.
  // `nearest` scrolls only when it is not in view, whether the page or the
  // content column scrolls, and the control's scroll margins clear what sticks.
  useLayoutEffect(() => {
    const focused = document.activeElement
    const report = sectionRef.current?.parentElement
    if (!(focused instanceof HTMLElement) || !report?.contains(focused)) return
    focused.scrollIntoView({ block: 'nearest' })
  }, [theme?.kind, response])

  const id = sectionId(step)

  return (
    <section ref={sectionRef} id={id} data-step={step} className="territorios-etapa-painel" aria-labelledby={`${id}-titulo`}>
      <div className="territorios-etapa-cabecalho">
        <h3 id={`${id}-titulo`} className="territorios-etapa-titulo" style={{ color: STEP_COLORS[step] }} tabIndex={-1}>
          <StepIcon step={step} />
          {STEP_LABELS[step]}
        </h3>
        <p className="territorios-etapa-pergunta">{script.question(step, territoryNames(territory, type))}</p>
      </div>
      <StepContent step={step} territory={territory} type={type} load={load} expired={expired} onRetry={onRetry} mapYears={mapYears} />
    </section>
  )
}
