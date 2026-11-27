'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import type { ReactNode } from 'react'
import StepChart from './StepChart'
import { useStoryScript } from './StoryScriptContext'
import type { ThemeLoad } from './ThemeStep'
import WhyBox from './WhyBox'
import StepFigure from './charts/StepFigure'
import { UI_ICONS } from '@/config/territorios/icons'
import { STEP_COLORS } from '@/config/territorios/palette'
import { GLOSSARY_SLUGS, STEP_LABELS, type TerritoryType } from '@/config/territorios/story'
import { CHART_SCRIPT, FEMININE_TYPES, TERRITORY_SCRIPT, UI } from '@/config/territorios/storyScript'
import { stepAnswer, territoryIndicators } from '@/lib/territorios/storyText'
import { formatPercent } from '@/lib/territorios/storyValues'
import type { StepId, TerritoryPayload } from '@/types/territorios'

export interface StepContentProps {
  step:      StepId
  territory: TerritoryPayload
  type:      TerritoryType
  /** Ignored on the territory step, which needs no theme request. */
  load:      ThemeLoad
  expired:   boolean
  onRetry:   () => void
  /** Between the answer and "Por que importa?": the land use step's year switch. */
  children?: ReactNode
}

/**
 * What a step shows under its question: the answer and its charts, or the
 * territory's cards, then why the theme matters. Its headings sit under the
 * tab's title, at level 4.
 */
export default function StepContent({
  step, territory, type, load, expired, onRetry, children,
}: StepContentProps) {
  const script = useStoryScript()
  const color = STEP_COLORS[step]
  const theme = step === 'territorio' ? null : load
  const response = theme?.kind === 'ready' ? theme.response : undefined
  const answer = stepAnswer(step, { territory, type, response, script })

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
    body = (
      <div className="territorios-grafico">
        <h4 className="territorios-grafico-titulo">{CHART_SCRIPT.titles.territorio}</h4>
        <div className="territorios-cartao">
          <span className="territorios-cartao-icone">
            <img src={UI_ICONS.area} alt="" width={24} height={24} />
          </span>
          <div className="territorios-cartao-conteudo">
            <p className="territorios-cartao-rotulo">{UI.areaLabel}</p>
            {answer.headline && <StepFigure value={answer.headline.value} unit={answer.headline.unit} color={color} />}
            {answer.sentence && <p className="territorios-resposta-frase">{answer.sentence}</p>}
          </div>
        </div>
        {territory.caatingaSharePct !== null && (
          <div className="territorios-cartao">
            <span className="territorios-cartao-icone">
              <img src={UI_ICONS.leaf} alt="" width={24} height={24} />
            </span>
            <div className="territorios-cartao-conteudo">
              <p className="territorios-cartao-rotulo">{UI.biomeShareLabel}</p>
              <StepFigure
                value={formatPercent(territory.caatingaSharePct)}
                unit={TERRITORY_SCRIPT.inBiome(type.unitLabel, FEMININE_TYPES.has(type.id))}
                color={color}
              />
            </div>
          </div>
        )}
        <ul className="territorios-indicadores">
          {territoryIndicators({ territory, type, script }).map((item) => (
            <li key={item.text} className="territorios-indicador">
              <p className="territorios-indicador-valor">{item.value}</p>
              <p className="territorios-indicador-texto">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    )
  } else {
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

  const why = step === 'territorio' ? null : script.why[step]

  return (
    <>
      <div className="territorios-passo-texto">{body}</div>
      {children}
      {why && (
        <WhyBox title={why.title} text={why.text} source={why.source} glossarySlug={GLOSSARY_SLUGS[step]} />
      )}
    </>
  )
}
