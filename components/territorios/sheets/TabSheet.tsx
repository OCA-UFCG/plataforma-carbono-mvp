'use client'

// One A4 page of "Baixar" (Figma 19591:15361–16024 and their notes,
// 19591:17198; spec, "'Baixar' and the A4 sheets"): 794 × 1123, the header
// band with the territory, the tab's title and question, its cards, charts
// and tables as the screen draws them (StepContent, variant "sheet") with
// the map after the first card, "Por que importa?", and the footer with the
// source, the note on the map and the link to the tab on the screen.

import type { ReactNode } from 'react'
import OutlineMap from './OutlineMap'
import { formatShare } from '../charts/ChartFigure'
import StepContent from '../StepContent'
import StepIcon from '../StepIcon'
import { useStoryScript } from '../StoryScriptContext'
import type { ThemeLoad } from '../ThemeStep'
import { REPORT } from '@/config/territorios/chooserScript'
import { STEP_COLORS } from '@/config/territorios/palette'
import { STEP_LABELS, type TerritoryType } from '@/config/territorios/story'
import { SHEET_SCRIPT, UI } from '@/config/territorios/storyScript'
import { COMPARATOR_YEARS, comparatorShares } from '@/lib/territorios/comparator'
import { landUseChart } from '@/lib/territorios/storyValues'
import { bandSubtitle, bandTitle, measuredInsideBiome, territoryNames } from '@/lib/territorios/territoryNames'
import type { StepId, TerritoryPayload, TerritoryTypeId } from '@/types/territorios'
import '@/app/territorios-folhas.css'

export interface TabSheetProps {
  step:      StepId
  territory: TerritoryPayload
  type:      TerritoryType
  /** Ignored on the territory's sheet, which needs no theme. */
  load:      ThemeLoad
  /** The day the sheets were made, dd/mm/aaaa. */
  date:      string
  /** The tab on the screen, as an absolute address (sheetPath). */
  link:      string
  /** The land use sheet's two maps, the years the screen's comparator shows; 1985 and 2025 by default. */
  mapYears?: readonly [number, number]
  /** The session is gone: a retry would only fail again. */
  expired:   boolean
  /** Asks again for the sheet's theme after it failed, from the dialog; the button stays off the print. */
  onRetry:   () => void
}

/** The map's box beside its legend, and each of the land use sheet's two (Figma 19591:15361, 19591:15586). */
const MAP_WIDTH = 534
const HALF_MAP_WIDTH = 356
/** Each frame sizes its map to what the page leaves it; the rain's as Campina Grande's (19591:16281). */
const MAP_HEIGHT: Record<StepId, number> = {
  territorio: 250, chuva: 226, uso: 250, fogo: 187, estoque: 229, fluxo: 250,
}

/** The scale bar the frames draw: 100 km on a state, 10 km on a municipality (19591:17198, note 4). */
const PREFERRED_KM: Partial<Record<TerritoryTypeId, number>> = { estado: 100, municipio: 10 }

const DEFAULT_YEARS: readonly [number, number] = [COMPARATOR_YEARS.left, COMPARATOR_YEARS.right]

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <ul className="territorios-folha-legenda">
      <li>
        <span className="territorios-folha-amostra" style={{ background: color }} />
        {label}
      </li>
    </ul>
  )
}

/**
 * The sheet's map and its legend: one map with the legend beside it, or the
 * land use sheet's two years side by side with the legend under them.
 */
function SheetMap({ step, territory, type, load, mapYears }: {
  step:      StepId
  territory: TerritoryPayload
  type:      TerritoryType
  load:      ThemeLoad
  mapYears:  readonly [number, number]
}) {
  const color = STEP_COLORS[step]
  const preferredKm = PREFERRED_KM[type.id] ?? null
  const legend = <Legend color={color} label={measuredInsideBiome(territory, type) ? SHEET_SCRIPT.insideBiome : SHEET_SCRIPT.analysed} />

  if (step !== 'uso') {
    return (
      <div className="territorios-folha-mapa-linha">
        <OutlineMap geometry={territory.geometry} width={MAP_WIDTH} height={MAP_HEIGHT[step]} color={color} preferredKm={preferredKm} />
        {legend}
      </div>
    )
  }

  const response = load.kind === 'ready' ? load.response : null
  const data = response?.status === 'available' && response.data?.theme === 'uso' ? response.data : null
  const shares = comparatorShares(data ? landUseChart(data, territory)?.series.here : null)
  return (
    <div className="territorios-folha-mapas">
      <div className="territorios-folha-mapa-linha">
        {mapYears.map((year) => {
          const share = shares[year]
          return (
            <OutlineMap key={year} geometry={territory.geometry} width={HALF_MAP_WIDTH} height={MAP_HEIGHT.uso} color={color} preferredKm={preferredKm}>
              <p className="territorios-folha-mapa-ano">
                <span className="territorios-folha-mapa-ano-valor">{year}</span>
                {share !== null && share !== undefined && <span>{SHEET_SCRIPT.yearShare(formatShare(share))}</span>}
              </p>
            </OutlineMap>
          )
        })}
      </div>
      {legend}
    </div>
  )
}

export default function TabSheet({
  step, territory, type, load, date, link, mapYears = DEFAULT_YEARS, expired, onRetry,
}: TabSheetProps) {
  const script = useStoryScript()
  const names = territoryNames(territory, type)
  const color = STEP_COLORS[step]
  const settled = step === 'territorio' || load.kind === 'ready'
  const map: ReactNode = settled && <SheetMap step={step} territory={territory} type={type} load={load} mapYears={mapYears} />

  return (
    <article className="territorios-folha" data-step={step}>
      <header className="territorios-folha-cabecalho">
        <div className="territorios-folha-marca">
          <p className="territorios-folha-caativar">{SHEET_SCRIPT.brand}</p>
          <p className="territorios-folha-data">{SHEET_SCRIPT.dated(date)}</p>
        </div>
        <p className="territorios-folha-sobretitulo">{UI.eyebrow}</p>
        <h2 className="territorios-folha-titulo">{bandTitle(territory, type)}</h2>
        <p className="territorios-folha-subtitulo">
          {`${REPORT.cut}: `}<b>{type.unitLabel.toLocaleLowerCase('pt-BR')}</b>{` · ${bandSubtitle(territory, type)}`}
        </p>
      </header>

      <div className="territorios-folha-miolo">
        <h3 className="territorios-folha-aba" style={{ color }}>
          <StepIcon step={step} />
          {STEP_LABELS[step]}
        </h3>
        <p className="territorios-folha-pergunta">{script.question(step, names)}</p>
        <StepContent
          step={step}
          territory={territory}
          type={type}
          load={load}
          expired={expired}
          onRetry={onRetry}
          mapYears={mapYears}
          variant="sheet"
          map={map}
        />
      </div>

      <footer className="territorios-folha-rodape">
        <p className="territorios-folha-fonte"><b>{UI.sourceLabel}</b>{` ${script.drawer[step].source}`}</p>
        <p>{step === 'territorio' ? SHEET_SCRIPT.mapNote : SHEET_SCRIPT.themeMapNote}</p>
        <p className="territorios-folha-link">{link}</p>
      </footer>
    </article>
  )
}
