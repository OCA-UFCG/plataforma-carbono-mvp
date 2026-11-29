'use client'

import type { ReactNode } from 'react'
import CaatingaInterativa from './CaatingaInterativa'
import StepChart from './StepChart'
import { useStoryScript } from './StoryScriptContext'
import type { ThemeLoad } from './ThemeStep'
import Section from './charts/Section'
import ClassTag from './kpi/ClassTag'
import CountCard, { type CountCardProps } from './kpi/CountCard'
import KpiCard from './kpi/KpiCard'
import KpiPair from './kpi/KpiPair'
import ShareBar from './kpi/ShareBar'
import StatTile from './kpi/StatTile'
import {
  CLASS_TAG_COLORS,
  FIRE_FIGURE_COLORS,
  FLUX_FIGURE_COLORS,
  LAND_USE_FIGURE_COLORS,
  RAIN_FIGURE_COLORS,
  STEP_COLORS,
  STOCK_FIGURE_COLORS,
} from '@/config/territorios/palette'
import { STEP_LABELS, type TerritoryType } from '@/config/territorios/story'
import { CHART_SCRIPT, FEMININE_TYPES, TERRITORY_SCRIPT, UI, type StoryScript } from '@/config/territorios/storyScript'
import {
  fireCards,
  fluxCards,
  landUseCards,
  rainCards,
  stepAnswer,
  stockCards,
  territoryIndicators,
  type PairCard,
} from '@/lib/territorios/storyText'
import { areaParts, formatNumber } from '@/lib/territorios/storyValues'
import { isPartial, scopePhrase, territoryNames } from '@/lib/territorios/territoryNames'
import type { StepId, TerritoryPayload, ThemeResponse } from '@/types/territorios'

const COMMUNITY_KINDS: CountCardProps['kind'][] = ['indigenous', 'quilombola', 'settlement']

/** Where a tab is drawn: the screen, or an A4 sheet, static, with its map after the first card. */
export type StepVariant = 'screen' | 'sheet'

/**
 * The Território tab (Figma 19591:12020, 19591:12927): the share inside the
 * biome and the area analysed, the share bar, the tiles of the share of the
 * biome and the rank, and the communities counted inside. The bioma has no
 * share of itself, so it keeps the area and the counters; a type whose file
 * carries no share keeps the area without the share card and the bar.
 */
function TerritoryBody({ territory, type, script, color, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  script:    StoryScript
  color:     string
  map?:      ReactNode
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
      {map}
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

/**
 * The Chuva tab (Figma 19591:12116, 19591:13013): the last year's card with
 * its class, the means of the territory and of the Caatinga and the year's
 * rank, then the classes and the year-by-year chart (StepChart). Without the
 * series, or without the last year, the answer says so in place of the cards
 * it would fill.
 */
function RainBody({ territory, type, response, script, variant, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  response:  ThemeResponse | undefined
  script:    StoryScript
  variant:   StepVariant
  map?:      ReactNode
}) {
  const input = { territory, type, response, script }
  const { sentence } = stepAnswer('chuva', input)
  const cards = rainCards(input)
  const missing = sentence && <p className="territorios-resposta-frase">{sentence}</p>
  if (!cards) return <div className="territorios-resposta">{missing}{map}</div>

  const { year, stats } = cards
  return (
    <div className="territorios-kpis">
      {missing}
      {year && (
        <KpiCard
          size="hero"
          label={year.label}
          tag={<ClassTag kind={year.kind} label={year.tag} />}
          value={year.value}
          unit={year.unit}
          caption={year.caption}
          color={CLASS_TAG_COLORS[year.kind].text}
        />
      )}
      {map}
      <div className="territorios-kpi-linha">
        {stats.map((stat) => (
          <KpiCard
            key={stat.key}
            size="medium"
            label={stat.label}
            value={stat.value}
            unit={stat.unit}
            caption={stat.caption}
            color={stat.key === 'rank' ? RAIN_FIGURE_COLORS.rank : RAIN_FIGURE_COLORS.mean}
          />
        ))}
      </div>
      {response && <StepChart theme="chuva" response={response} territory={territory} type={type} variant={variant} />}
    </div>
  )
}

/**
 * The Uso da terra tab (Figma 19591:12316, 19591:13217): the native
 * vegetation in the last year, the territory's beside the Caatinga's, then
 * the year-by-year chart (StepChart), 16 under them. Without both years the
 * answer says so in place of the cards.
 */
function LandUseBody({ territory, type, response, script, mapYears, variant, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  response:  ThemeResponse | undefined
  script:    StoryScript
  mapYears?: readonly [number, number]
  variant:   StepVariant
  map?:      ReactNode
}) {
  const input = { territory, type, response, script }
  const cards = landUseCards(input)
  if (!cards) {
    const { sentence } = stepAnswer('uso', input)
    return <div className="territorios-resposta">{sentence && <p className="territorios-resposta-frase">{sentence}</p>}{map}</div>
  }

  return (
    <>
      <KpiPair cards={cards.map((card) => ({ ...card, color: LAND_USE_FIGURE_COLORS[card.key] }))} />
      {map}
      {response && <StepChart theme="uso" response={response} territory={territory} type={type} mapYears={mapYears} variant={variant} />}
    </>
  )
}

/**
 * The Fogo tab (Figma 19591:12454, 19591:13358): the share that burned at
 * least once, the territory's beside the Caatinga's, then the year-by-year
 * chart and the recurrence (StepChart), 16 under them. Where nothing burned,
 * the cards stay and the answer says so in place of the chart and the table;
 * without data, it says so in place of the cards too.
 */
function FireBody({ territory, type, response, script, variant, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  response:  ThemeResponse | undefined
  script:    StoryScript
  variant:   StepVariant
  map?:      ReactNode
}) {
  const input = { territory, type, response, script }
  const cards = fireCards(input)
  const { sentence } = stepAnswer('fogo', input)
  const said = sentence && <p className="territorios-resposta-frase">{sentence}</p>
  if (!cards) return <div className="territorios-resposta">{said}{map}</div>

  return (
    <>
      <KpiPair cards={cards.map((card) => ({ ...card, color: FIRE_FIGURE_COLORS[card.key] }))} />
      {map}
      {said}
      {response && <StepChart theme="fogo" response={response} territory={territory} type={type} variant={variant} />}
    </>
  )
}

/**
 * The Estoque tab (Figma 19591:12689, 19591:13583): the territory's total,
 * then its stock per hectare beside the Caatinga's under their question, and
 * where the carbon is (StepChart), 16 apart. A card alone, on the biome
 * itself or without the biome's figure, compares nothing and goes without
 * the question. Without stock, the answer says so in place of all of it.
 */
function StockBody({ territory, type, response, script, variant, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  response:  ThemeResponse | undefined
  script:    StoryScript
  variant:   StepVariant
  map?:      ReactNode
}) {
  const input = { territory, type, response, script }
  const cards = stockCards(input)
  if (!cards) {
    const { sentence } = stepAnswer('estoque', input)
    return <div className="territorios-resposta">{sentence && <p className="territorios-resposta-frase">{sentence}</p>}{map}</div>
  }

  const t = CHART_SCRIPT.estoque
  const { total, density } = cards
  const pair = <KpiPair cards={density.map((card) => ({ ...card, color: STOCK_FIGURE_COLORS[card.key] }))} />
  return (
    <>
      <KpiCard size="large" label={total.label} value={total.value} unit={total.unit} caption={total.caption} color={STOCK_FIGURE_COLORS.here} />
      {map}
      {density.length > 1
        ? (
          <Section level={4} title={t.compareTitle(territoryNames(territory, type).the)} text={t.compareText} className="tg-section--pair">
            {pair}
          </Section>
        )
        : pair}
      {response && <StepChart theme="estoque" response={response} territory={territory} type={type} variant={variant} />}
    </>
  )
}

/** A card per hectare's color: the anchor green, as drawn, and the territory's the emission red where its trees lançaram. */
function perHaColor(key: PairCard['key'], kind: 'removal' | 'emission'): string {
  if (key === 'biome') return FLUX_FIGURE_COLORS.biome
  return kind === 'emission' ? CLASS_TAG_COLORS.emission.text : FLUX_FIGURE_COLORS.here
}

/**
 * The Fluxo tab (Figma 19591:12828, 19591:13723): the balance of the areas
 * with trees with its class, the tree cover bar (StepChart), then the carbon
 * per hectare with trees beside the Caatinga's under their question, 16
 * apart. The cards per hectare are left out where neither way won and where
 * the territory and the biome went opposite ways (fluxCards). Where GFW maps
 * no trees, the answer says so in place of all of it.
 */
function FluxBody({ territory, type, response, script, variant, map }: {
  territory: TerritoryPayload
  type:      TerritoryType
  response:  ThemeResponse | undefined
  script:    StoryScript
  variant:   StepVariant
  map?:      ReactNode
}) {
  const input = { territory, type, response, script }
  const cards = fluxCards(input)
  if (!cards) {
    const { sentence } = stepAnswer('fluxo', input)
    return <div className="territorios-resposta">{sentence && <p className="territorios-resposta-frase">{sentence}</p>}{map}</div>
  }

  const { balance, perHa } = cards
  const kind = balance.kind
  return (
    <>
      <KpiCard
        size="hero"
        label={balance.label}
        tag={kind && balance.tag && <ClassTag kind={kind} label={balance.tag} />}
        value={balance.value}
        unit={balance.unit}
        caption={balance.caption}
        color={kind ? CLASS_TAG_COLORS[kind].text : FLUX_FIGURE_COLORS.neutral}
      />
      {map}
      {response && <StepChart theme="fluxo" response={response} territory={territory} type={type} variant={variant} />}
      {kind && perHa && (
        <Section level={4} title={CHART_SCRIPT.fluxo.perHaTitle} text={perHa.text} className="tg-section--pair">
          <KpiPair cards={perHa.cards.map((card) => ({ ...card, color: perHaColor(card.key, kind) }))} />
        </Section>
      )}
    </>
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
  /** The years the map draws on the land use tab, left and right, which its chart marks. */
  mapYears?: readonly [number, number]
  /**
   * An A4 sheet (Figma 19591:15361–16024) draws the same cards, charts and
   * tables, with nothing to press on paper: the charts on their default year,
   * the retry button kept off the print, and "Por que importa?" in place of
   * the Caatinga Interativa box.
   */
  variant?:  StepVariant
  /** On a sheet, its map, after the tab's first card or pair of cards. */
  map?:      ReactNode
}

/**
 * What a step shows under its question: the answer and its charts, or the
 * territory's cards, then the Caatinga Interativa box and the source of the
 * data. Its headings sit under the tab's title, at level 4. A theme still
 * loading or unavailable shows that alone, without the map of a sheet.
 */
export default function StepContent({
  step, territory, type, load, expired, onRetry, mapYears, variant = 'screen', map,
}: StepContentProps) {
  const script = useStoryScript()
  const color = STEP_COLORS[step]
  const theme = step === 'territorio' ? null : load
  const response = theme?.kind === 'ready' ? theme.response : undefined

  let body: ReactNode
  if (theme?.kind === 'loading') {
    // Not a live region on a sheet: "Todas as abas" opens up to five sheets
    // loading at once, and the dialog speaks once, when all have settled
    // (SheetDialog).
    body = <p className="territorios-estado" role={variant === 'screen' ? 'status' : undefined}>{UI.loading}</p>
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
    body = <TerritoryBody territory={territory} type={type} script={script} color={color} map={map} />
  } else {
    const input = { territory, type, response, script, variant, map }
    if (step === 'chuva') body = <RainBody {...input} />
    else if (step === 'uso') body = <LandUseBody {...input} mapYears={mapYears} />
    else if (step === 'fogo') body = <FireBody {...input} />
    else if (step === 'estoque') body = <StockBody {...input} />
    else body = <FluxBody {...input} />
  }

  return (
    <>
      <div className="territorios-passo-texto">{body}</div>
      <CaatingaInterativa step={step} names={territoryNames(territory, type)} variant={variant} />
    </>
  )
}
