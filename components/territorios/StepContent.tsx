'use client'

import type { ReactNode } from 'react'
import CaatingaInterativa from './CaatingaInterativa'
import StepChart from './StepChart'
import { useStoryScript } from './StoryScriptContext'
import type { ThemeLoad } from './ThemeStep'
import StepFigure from './charts/StepFigure'
import CountCard, { type CountCardProps } from './kpi/CountCard'
import KpiCard from './kpi/KpiCard'
import ShareBar from './kpi/ShareBar'
import StatTile from './kpi/StatTile'
import { STEP_COLORS } from '@/config/territorios/palette'
import { STEP_LABELS, type TerritoryType } from '@/config/territorios/story'
import { FEMININE_TYPES, TERRITORY_SCRIPT, UI, type StoryScript } from '@/config/territorios/storyScript'
import { stepAnswer, territoryIndicators } from '@/lib/territorios/storyText'
import { areaParts, formatNumber } from '@/lib/territorios/storyValues'
import { isPartial, scopePhrase, territoryNames } from '@/lib/territorios/territoryNames'
import type { StepId, TerritoryPayload } from '@/types/territorios'

const COMMUNITY_KINDS: CountCardProps['kind'][] = ['indigenous', 'quilombola', 'settlement']

/**
 * The Território tab (Figma 19591:12020, 19591:12927): the share inside the
 * biome and the area analysed, the share bar, the tiles of the share of the
 * biome and the rank, and the communities counted inside. The bioma has no
 * share of itself, so it keeps the area and the counters; a type whose file
 * carries no share keeps the area without the share card and the bar.
 */
function TerritoryBody({ territory, type, script, color }: {
  territory: TerritoryPayload
  type:      TerritoryType
  script:    StoryScript
  color:     string
}) {
  const t = TERRITORY_SCRIPT.cards
  const names = territoryNames(territory, type)
  const partial = isPartial(territory, type)
  const share = territory.caatingaSharePct
  const area = areaParts(territory.areaHa)
  const unit = type.unitLabel.toLocaleLowerCase('pt-BR')
  const tiles = territoryIndicators({ territory, type, script })
  const counts = territory.communities
  // The frame counts a partial territory's communities "na área analisada".
  const scope = partial ? t.analysedArea : scopePhrase(territory, type)
  // Without a share (the indigenous lands' file has none), whether the area
  // is the whole territory is unknown, and the caption says neither.
  let areaCaption: string | undefined
  if (partial) areaCaption = t.areaPartial(names.of)
  else if (share !== null || type.id === 'bioma') areaCaption = t.areaWhole(unit, FEMININE_TYPES.has(type.id))

  return (
    <div className="territorios-kpis">
      <div className="territorios-kpi-linha">
        {share !== null && (
          <KpiCard size="large" label={t.insideLabel} value={formatNumber(share)} unit="%" caption={t.inside(names.of)} color={color} />
        )}
        <KpiCard
          size="large"
          label={t.areaLabel}
          value={area.value}
          unit={area.unit}
          caption={areaCaption}
          color={color}
        />
      </div>
      {share !== null && <ShareBar insidePct={share} color={color} partial={partial} />}
      {tiles.length > 0 && (
        <div className="territorios-kpi-linha territorios-kpi-linha--tiles">
          {tiles.map((tile) => <StatTile key={tile.text} value={tile.value} text={tile.text} />)}
        </div>
      )}
      {counts && (
        <div className="territorios-kpi-linha territorios-kpi-linha--contadores">
          {COMMUNITY_KINDS.map((kind) => <CountCard key={kind} kind={kind} count={counts[kind]} scope={scope} />)}
        </div>
      )}
    </div>
  )
}

export interface StepContentProps {
  step:      StepId
  territory: TerritoryPayload
  type:      TerritoryType
  /** Ignored on the territory step, which needs no theme request. */
  load:      ThemeLoad
  expired:   boolean
  onRetry:   () => void
}

/**
 * What a step shows under its question: the answer and its charts, or the
 * territory's cards, then the Caatinga Interativa box and the source of the
 * data. Its headings sit under the tab's title, at level 4.
 */
export default function StepContent({
  step, territory, type, load, expired, onRetry,
}: StepContentProps) {
  const script = useStoryScript()
  const color = STEP_COLORS[step]
  const theme = step === 'territorio' ? null : load
  const response = theme?.kind === 'ready' ? theme.response : undefined

  let body: ReactNode
  if (theme?.kind === 'loading') {
    body = <p className="territorios-estado" role="status">{UI.loading}</p>
  } else if (theme && (theme.kind === 'failed' || theme.response.status === 'unavailable')) {
    const rateLimited = theme.kind === 'failed' && theme.rateLimited
    body = (
      <div className="territorios-estado" role="status">
        <p>{rateLimited ? UI.rateLimited : UI.unavailable}</p>
        {!expired && (
          <button
            type="button"
            className="territorios-btn territorios-btn--contorno territorios-no-print"
            onClick={onRetry}
            aria-label={`${UI.retry}: ${STEP_LABELS[step]}`}
          >
            {UI.retry}
          </button>
        )}
      </div>
    )
  } else if (step === 'territorio') {
    body = <TerritoryBody territory={territory} type={type} script={script} color={color} />
  } else {
    const answer = stepAnswer(step, { territory, type, response, script })
    body = (
      <>
        <div className="territorios-resposta">
          {answer.headline && <StepFigure value={answer.headline.value} unit={answer.headline.unit} color={color} />}
          {answer.sentence && <p className="territorios-resposta-frase">{answer.sentence}</p>}
        </div>
        {response && <StepChart theme={step} response={response} territory={territory} type={type} />}
      </>
    )
  }

  return (
    <>
      <div className="territorios-passo-texto">{body}</div>
      <CaatingaInterativa step={step} names={territoryNames(territory, type)} />
    </>
  )
}
