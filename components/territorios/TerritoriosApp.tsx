'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DOWNLOAD_TRIGGER_ID } from './DownloadMenu'
import { TabNav } from './PanelNav'
import ReportActions, { type LocationBadge } from './ReportActions'
import ReportBand from './ReportBand'
import ReportTabs from './ReportTabs'
import ReportTop from './ReportTop'
import { useStoryScript } from './StoryScriptContext'
import ThemeStep, { type ThemeLoad } from './ThemeStep'
import TypeCards from './TypeCards'
import SheetDialog from './sheets/SheetDialog'
import TabSheet from './sheets/TabSheet'
import {
  BIOMA_FEATURE_ID,
  BIOMA_RECORTE_ID,
  STEP_LABELS,
  STORY_THEMES,
  territoryTypeByRecorte,
  type TerritoryType,
} from '@/config/territorios/story'
import { CHOOSER, REPORT } from '@/config/territorios/chooserScript'
import { UI } from '@/config/territorios/storyScript'
import { RECORTE_DATA_VERSION } from '@/lib/mapa/recorteDataVersion'
import {
  comparatorShares,
  comparatorYearsFor,
  pickComparatorYear,
  type ComparatorPick,
  type ComparatorSide,
} from '@/lib/territorios/comparator'
import { topClearance } from '@/lib/territorios/scrollClearance'
import { rainLegendMarker, stockLegendMarker } from '@/lib/territorios/storyText'
import { landUseChart } from '@/lib/territorios/storyValues'
import {
  nextStep,
  previousStep,
  sectionId,
  sheetPath,
  sheetSteps,
  sheetsSettled,
  stepFromQuery,
  storyPath,
  wantedThemes,
  type SheetScope,
} from '@/lib/territorios/storyTabs'
import { bandSubtitle, bandTitle, territoryNames } from '@/lib/territorios/territoryNames'
import type { StepId, TerritoryPayload, ThemeId, ThemeResponse } from '@/types/territorios'

// MapLibre needs WebGL and window.
const StoryMap = dynamic(() => import('./StoryMap'), {
  ssr: false,
  loading: () => <div className="territorios-mapa" />,
})

// The chooser draws every territory of the type on a MapLibre map as well.
const TerritoryChooser = dynamic(() => import('./TerritoryChooser'), {
  ssr: false,
  loading: () => <p className="territorios-contagem" role="status">{CHOOSER.loading}</p>,
})

export interface TerritoriosAppProps {
  initialRecorte: string
  initialFeicao:  string
  initialEtapa:   string
  /**
   * The site footer, rendered by the page. On a desktop screen the report's
   * content column scrolls on its own and ends with it, while the page's own
   * footer hides (territorios-relatorio.css).
   */
  footer?:        ReactNode
}

/**
 * Theme requests in flight at once. Two, for the reason ReportClient gives:
 * each one can be a live Earth Engine reduction, and the per-IP rate limiter is
 * shared with the tile requests of the same report.
 */
const CONCURRENCY = 2

type TerritoryLoad =
  | { key: string; kind: 'ready'; payload: TerritoryPayload }
  | { key: string; kind: 'failed'; rateLimited: boolean }

type SettledLoad = Exclude<ThemeLoad, { kind: 'loading' }>

interface ThemeLoads {
  key:      string | null
  entries:  Partial<Record<ThemeId, SettledLoad>>
  /** Themes whose retry button cleared the entry; requested whichever tab is open. */
  retrying: ThemeId[]
}

interface Scheduler {
  key:        string
  controller: AbortController
  queue:      ThemeId[]
  inFlight:   Set<ThemeId>
}

/** The A4 sheets "Baixar" opened, kept with the territory they were opened on. */
interface Sheets {
  key:    string
  steps:  StepId[]
  /** The day they were made, dd/mm/aaaa, printed on each. */
  date:   string
  /** The site's address, before each sheet's link. */
  origin: string
}

const THEME_IDS = STORY_THEMES.map((t) => t.id)
const LOADING: ThemeLoad = { kind: 'loading' }
const FAILED: ThemeLoad = { kind: 'failed', rateLimited: false }
const NO_RETRIES: ThemeId[] = []
const NO_STEPS: StepId[] = []

function typeOf(recorteId: string): TerritoryType | null {
  return territoryTypeByRecorte(recorteId) ?? null
}

function isTheme(step: StepId): step is ThemeId {
  return (THEME_IDS as string[]).includes(step)
}

/** Type and territory an address names; the bioma has a single feature. */
function stateFromQuery(params: URLSearchParams): { type: TerritoryType | null; featureId: string } {
  const type = typeOf(params.get('recorte') ?? '')
  if (type?.recorteId === BIOMA_RECORTE_ID) return { type, featureId: BIOMA_FEATURE_ID }
  return { type, featureId: type ? params.get('feicao') ?? '' : '' }
}

/**
 * The whole Territórios tool as one section of a page: its title band stays,
 * and the body below it changes, from the gallery of types to the chooser and
 * the report (Figma 19254:37325). Each change of screen is an entry in the
 * browser's history; a change of tab replaces the current one.
 */
export default function TerritoriosApp({ initialRecorte, initialFeicao, initialEtapa, footer }: TerritoriosAppProps) {
  const pathname = usePathname()
  const script = useStoryScript()
  const [type, setType] = useState<TerritoryType | null>(() => typeOf(initialRecorte))
  const [featureId, setFeatureId] = useState(() => {
    const restored = typeOf(initialRecorte)
    if (restored?.recorteId === BIOMA_RECORTE_ID) return BIOMA_FEATURE_ID
    return restored ? initialFeicao : ''
  })
  const [tab, setTab] = useState<StepId>(() => stepFromQuery(initialEtapa))
  const [expired, setExpired] = useState(false)

  const [territoryLoad, setTerritoryLoad] = useState<TerritoryLoad | null>(null)
  const [territoryAttempt, setTerritoryAttempt] = useState(0)
  const [themeLoads, setThemeLoads] = useState<ThemeLoads>({ key: null, entries: {}, retrying: [] })
  const [comparatorPick, setComparatorPick] = useState<ComparatorPick | null>(null)
  const [sheets, setSheets] = useState<Sheets | null>(null)

  const sectionRef = useRef<HTMLElement | null>(null)
  const reportRef = useRef<HTMLDivElement | null>(null)
  /** The report's content column, which scrolls on its own on a desktop screen. */
  const columnRef = useRef<HTMLDivElement | null>(null)
  const bandHeadingRef = useRef<HTMLHeadingElement | null>(null)
  const schedulerRef = useRef<Scheduler | null>(null)
  /** Set when the visitor changes screen, since the control they used unmounts with the old one. */
  const moveFocusRef = useRef(false)
  /** Set by a panel's own button, which unmounts with the panel. */
  const focusPanelRef = useRef(false)

  const recorteId = type?.recorteId ?? null
  const territoryKey = recorteId && featureId ? `${recorteId}|${featureId}` : null
  // Loads are keyed by territory rather than reset on a change, so a stale
  // answer from the previous territory can never show under the new name.
  const territory = territoryLoad?.key === territoryKey ? territoryLoad : null
  const payload = territory?.kind === 'ready' ? territory.payload : null
  const entries = useMemo(
    () => (themeLoads.key === territoryKey ? themeLoads.entries : {}),
    [themeLoads, territoryKey],
  )
  const retrying = themeLoads.key === territoryKey ? themeLoads.retrying : NO_RETRIES
  // Open on the territory they were made for; another one closes them for
  // good, as it closes the menu (ReportActions keys it by territory), so the
  // browser's back and forward never bring them back.
  if (sheets && sheets.key !== territoryKey) setSheets(null)
  const openSheets = sheets && sheets.key === territoryKey ? sheets : null
  const sheetStepsOpen = openSheets?.steps ?? NO_STEPS
  // The comparator's years, which the map draws and the land use chart marks,
  // kept with the territory they were picked on, as the loads are: another
  // territory opens on 1985 and 2025, and so does a return to this one, as
  // its divider does (StoryMap leaves with the territory).
  if (comparatorPick && comparatorPick.key !== territoryKey) setComparatorPick(null)
  const comparatorYears = comparatorYearsFor(comparatorPick, territoryKey)
  const mapYears = useMemo(() => [comparatorYears.left, comparatorYears.right] as const, [comparatorYears.left, comparatorYears.right])
  const screen = !type ? 'intro' : !featureId ? 'search' : 'story'

  const onUnauthorized = useCallback(() => setExpired(true), [])

  const changeComparatorYear = useCallback((side: ComparatorSide, year: number) => {
    if (!territoryKey) return
    setComparatorPick((prev) => pickComparatorYear(prev, territoryKey, side, year))
  }, [territoryKey])

  // Tabs replace the entry; screens push one (see goTo).
  useEffect(() => {
    window.history.replaceState(null, '', storyPath(pathname, recorteId, featureId, tab))
  }, [pathname, recorteId, featureId, tab])

  // After a change of screen the band's title takes the focus; the chooser
  // puts it on its own question, and the report waits for its territory.
  useEffect(() => {
    if (!moveFocusRef.current) return
    if (screen === 'search' || (screen === 'story' && !payload)) return
    moveFocusRef.current = false
    bandHeadingRef.current?.focus({ preventScroll: true })
  }, [screen, payload])

  // A panel's own buttons unmount with it; the new panel's title takes the focus.
  useEffect(() => {
    if (!focusPanelRef.current) return
    focusPanelRef.current = false
    document.getElementById(`${sectionId(tab)}-titulo`)?.focus({ preventScroll: true })
  }, [tab])

  useEffect(() => {
    if (!recorteId || !featureId) return
    const key = `${recorteId}|${featureId}`
    const controller = new AbortController()
    const params = new URLSearchParams({ recorte: recorteId, feicao: featureId, v: RECORTE_DATA_VERSION })

    fetch(`/api/territorios/territorio?${params}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 401) setExpired(true)
        // A feature the server does not know came from a stale or edited
        // address: back to where a territory is chosen.
        if (res.status === 400 || res.status === 404) {
          setFeatureId('')
          if (recorteId === BIOMA_RECORTE_ID) setType(null)
          return
        }
        if (!res.ok) {
          setTerritoryLoad({ key, kind: 'failed', rateLimited: res.status === 429 })
          return
        }
        const body = await res.json() as TerritoryPayload
        if (!controller.signal.aborted) setTerritoryLoad({ key, kind: 'ready', payload: body })
      })
      .catch(() => {
        if (!controller.signal.aborted) setTerritoryLoad({ key, kind: 'failed', rateLimited: false })
      })

    return () => controller.abort()
  }, [recorteId, featureId, territoryAttempt])

  const requestThemes = useCallback((key: string, recorte: string, feicao: string, themes: ThemeId[]) => {
    let s = schedulerRef.current
    if (!s || s.key !== key || s.controller.signal.aborted) {
      if (themes.length === 0) return
      s?.controller.abort()
      s = { key, controller: new AbortController(), queue: [], inFlight: new Set() }
      schedulerRef.current = s
    }
    const scheduler = s

    const store = (theme: ThemeId, load: SettledLoad) => {
      if (scheduler.controller.signal.aborted) return
      setThemeLoads((prev) => {
        const same = prev.key === key
        return {
          key,
          entries:  { ...(same ? prev.entries : {}), [theme]: load },
          retrying: same ? prev.retrying.filter((t) => t !== theme) : [],
        }
      })
    }

    const load = async (theme: ThemeId) => {
      try {
        const params = new URLSearchParams({ recorte, feicao, tema: theme, v: RECORTE_DATA_VERSION })
        const res = await fetch(`/api/territorios/tema?${params}`, { signal: scheduler.controller.signal })
        if (res.status === 401) {
          setExpired(true)
          scheduler.queue = []
        }
        if (!res.ok) {
          store(theme, { kind: 'failed', rateLimited: res.status === 429 })
          return
        }
        store(theme, { kind: 'ready', response: await res.json() as ThemeResponse })
      } catch {
        store(theme, { kind: 'failed', rateLimited: false })
      }
    }

    const pump = () => {
      while (scheduler.inFlight.size < CONCURRENCY && scheduler.queue.length > 0) {
        const theme = scheduler.queue.shift()!
        scheduler.inFlight.add(theme)
        void load(theme).finally(() => {
          scheduler.inFlight.delete(theme)
          if (!scheduler.controller.signal.aborted) pump()
        })
      }
    }

    // A theme queued for a tab the visitor has already left would hold back
    // the ones now wanted; the requests in flight finish.
    scheduler.queue = scheduler.queue.filter((theme) => themes.includes(theme))
    for (const theme of themes) {
      if (!scheduler.inFlight.has(theme) && !scheduler.queue.includes(theme)) scheduler.queue.push(theme)
    }
    pump()
  }, [])

  // Follows the open tab, and every tab while their sheets are open, without
  // changing the open one. Failures stay until their retry button clears them.
  const missingThemes = useMemo(() => {
    if (!payload || expired) return []
    const wanted = new Set([...wantedThemes(tab), ...retrying, ...sheetStepsOpen.filter(isTheme)])
    return [...wanted].filter((theme) => !entries[theme])
  }, [payload, expired, tab, retrying, entries, sheetStepsOpen])

  // Called with an empty list too, which drops what is still queued.
  useEffect(() => {
    if (!recorteId || !featureId || !territoryKey) return
    requestThemes(territoryKey, recorteId, featureId, missingThemes)
  }, [missingThemes, recorteId, featureId, territoryKey, requestThemes])

  useEffect(() => () => schedulerRef.current?.controller.abort(), [territoryKey])

  const retryTheme = useCallback((theme: ThemeId) => {
    // With the session gone the request would only fail again; the banner
    // already says what to do.
    if (expired) return
    setThemeLoads((prev) => {
      if (!prev.entries[theme]) return prev
      const next = { ...prev.entries }
      delete next[theme]
      return { key: prev.key, entries: next, retrying: [...prev.retrying, theme] }
    })
  }, [expired])

  /** A new screen or tab starts at the top of the section, not where the previous one left the page. */
  const scrollToSection = useCallback(() => {
    const section = sectionRef.current
    if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [])

  /** Shows a screen of the section, without touching the history. */
  const show = useCallback((nextType: TerritoryType | null, nextFeature: string, step: StepId) => {
    moveFocusRef.current = true
    setType(nextType)
    setFeatureId(nextFeature)
    setTab(step)
    scrollToSection()
  }, [scrollToSection])

  function goTo(nextType: TerritoryType | null, nextFeature: string) {
    window.history.pushState(null, '', storyPath(pathname, nextType?.recorteId ?? null, nextFeature, 'territorio'))
    show(nextType, nextFeature, 'territorio')
  }

  // The browser's back and forward walk the same screens, and a report entry
  // reopens on the tab it was left at.
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const next = stateFromQuery(params)
      show(next.type, next.featureId, stepFromQuery(params.get('etapa') ?? ''))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [show])

  function chooseType(next: TerritoryType) {
    goTo(next, next.recorteId === BIOMA_RECORTE_ID ? BIOMA_FEATURE_ID : '')
  }

  const chooseTerritory = (id: string) => goTo(type, id)

  const changeType = () => goTo(null, '')

  // The bioma has no chooser, so another one means another type.
  const changeTerritory = () => (type?.recorteId === BIOMA_RECORTE_ID ? changeType() : goTo(type, ''))

  /**
   * A new tab opens at its top: the content column back at its start where it
   * scrolls on its own, and the report's top right under what sticks at the
   * top of the screen when the page had scrolled past it.
   */
  function scrollToReport() {
    const column = columnRef.current
    if (column && column.scrollTop > 0) column.scrollTop = 0
    const report = reportRef.current
    if (report && report.getBoundingClientRect().top < topClearance(report)) {
      report.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  /** A button between tabs: it unmounts with its panel, so the new tab's title takes the focus. */
  function openTab(step: StepId) {
    focusPanelRef.current = true
    setTab(step)
    scrollToReport()
  }

  /**
   * A tab of the bar, which stays in view on a desktop: the new tab opens at
   * its top too, and the focus stays on the tab, which stays mounted.
   */
  function selectTab(step: StepId) {
    setTab(step)
    scrollToReport()
  }

  /** "Baixar": the sheets of the open tab or of every tab, dated today. */
  function openSheetsFor(scope: SheetScope) {
    if (!territoryKey) return
    setSheets({
      key:    territoryKey,
      steps:  sheetSteps(scope, tab),
      date:   new Date().toLocaleDateString('pt-BR'),
      origin: window.location.origin,
    })
  }

  const loads = Object.fromEntries(
    THEME_IDS.map((theme) => [theme, entries[theme] ?? LOADING]),
  ) as Record<ThemeId, ThemeLoad>

  // With the session gone a theme never answers: its sheet says it is
  // unavailable rather than loading for good, and the print can go ahead.
  const sheetLoads = Object.fromEntries(
    THEME_IDS.map((theme) => [theme, expired && loads[theme].kind === 'loading' ? FAILED : loads[theme]]),
  ) as Record<ThemeId, ThemeLoad>

  const isBioma = type?.recorteId === BIOMA_RECORTE_ID

  // The rain tab marks the year's rain on the map's ramp (Figma 19591:12116),
  // the stock tab the stock per hectare (19591:12689).
  const markerOf = { chuva: rainLegendMarker, estoque: stockLegendMarker }
  const markerTab = tab === 'chuva' || tab === 'estoque' ? tab : null
  const markerLoad = markerTab && loads[markerTab]
  const legendMarker = markerTab && markerLoad?.kind === 'ready' && payload && type
    ? markerOf[markerTab]({ territory: payload, type, response: markerLoad.response, script })
    : null

  // Each comparator pill's native vegetation, from the land use tab's yearly series.
  const landUseLoad = entries.uso
  const shares = useMemo(() => {
    const response = landUseLoad?.kind === 'ready' ? landUseLoad.response : null
    const data = response?.status === 'available' && response.data?.theme === 'uso' ? response.data : null
    return comparatorShares(data && payload ? landUseChart(data, payload)?.series.here : null)
  }, [landUseLoad, payload])
  const comparator = tab === 'uso'
    ? { left: comparatorYears.left, right: comparatorYears.right, onChange: changeComparatorYear, shares }
    : undefined

  const names = payload && type ? territoryNames(payload, type) : null

  // At the foot of the content column: back to the previous tab, or out of the
  // report from the first; on to the next, by its name and the question it opens on.
  const previous = previousStep(tab)
  const next = nextStep(tab)
  const stepNav = names && (
    <TabNav
      back={previous
        ? { label: STEP_LABELS[previous], onClick: () => openTab(previous) }
        : isBioma ? { label: REPORT.cut, onClick: changeType } : { label: REPORT.location, onClick: changeTerritory }}
      next={next
        ? { label: STEP_LABELS[next], detail: script.question(next, names), onClick: () => openTab(next) }
        : undefined}
    />
  )
  const territoryTitle = payload && type ? bandTitle(payload, type) : null
  // The report names its territory under its eyebrow, and what part of the
  // Caatinga it covers; the gallery and the chooser keep the section's question.
  const onReport = screen === 'story' && payload !== null && type !== null
  const bandTitleText = onReport && territoryTitle ? territoryTitle : script.intro.title
  const location: LocationBadge | null | undefined =
    screen === 'search' ? null
      : isBioma ? { value: REPORT.biomeLocation, onEdit: null }
        : territoryTitle ? { value: territoryTitle, onEdit: changeTerritory }
          : undefined

  return (
    <section ref={sectionRef} className="territorios-secao" aria-labelledby="territorios-secao-titulo">
      {/* One tree on every screen, so a change of screen keeps the band's heading. */}
      <ReportTop stuck={screen !== 'intro'}>
        <ReportBand
          title={bandTitleText}
          headingRef={bandHeadingRef}
          eyebrow={onReport ? UI.eyebrow : undefined}
          subtitle={onReport ? bandSubtitle(payload, type) : undefined}
          lead={screen === 'intro' ? script.intro.lead : undefined}
        >
          {screen !== 'intro' && type && (
            <ReportActions
              type={type}
              onChangeType={changeType}
              location={location}
              shareTitle={screen === 'story' ? territoryTitle : null}
              download={screen === 'story' && payload && territoryKey ? { key: territoryKey, tab, onChoose: openSheetsFor } : null}
            />
          )}
        </ReportBand>

        {screen !== 'intro' && (
          <ReportTabs
            current={screen === 'search' ? 'localizacao' : tab}
            stepsEnabled={payload !== null}
            onLocation={screen === 'story' && !isBioma ? changeTerritory : null}
            onSelect={selectTab}
          />
        )}
      </ReportTop>

      {expired && (
        <p className="territorios-aviso territorios-no-print" role="alert">
          {UI.sessionExpired}{' '}
          <a href={`/login?redirect=${encodeURIComponent(storyPath(pathname, recorteId, featureId, tab))}`}>{UI.signIn}</a>
        </p>
      )}

      {!(screen === 'story' && payload) && (
        <div className="container territorios">
          {screen === 'intro' && <TypeCards onSelect={chooseType} />}

          {screen === 'search' && type && (
            <TerritoryChooser
              key={type.id}
              type={type}
              onChoose={chooseTerritory}
              onBack={changeType}
              onUnauthorized={onUnauthorized}
            />
          )}

          {screen === 'story' && !territory && <p className="territorios-estado" role="status">{UI.loading}</p>}

          {screen === 'story' && territory?.kind === 'failed' && (
            <div className="territorios-estado" role="status">
              <p>{territory.rateLimited ? UI.rateLimited : UI.territoryUnavailable}</p>
              {!expired && (
                <button
                  type="button"
                  className="territorios-btn territorios-btn--contorno"
                  onClick={() => { setTerritoryLoad(null); setTerritoryAttempt((n) => n + 1) }}
                >
                  {UI.retry}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* The report runs from edge to edge (Figma 19591:12020): the open tab
          and the buttons between tabs in the content column, the map in the
          column beside it. On a desktop screen the content column scrolls on
          its own and ends with the site footer, as the prototype draws it. */}
      {screen === 'story' && type && payload && (
        <div ref={reportRef} className="territorios-relatorio">
          <div ref={columnRef} className="territorios-relatorio-rolagem">
            <div className="territorios-relatorio-conteudo">
              <ThemeStep
                key={tab}
                step={tab}
                territory={payload}
                type={type}
                load={isTheme(tab) ? loads[tab] : LOADING}
                expired={expired}
                onRetry={() => { if (isTheme(tab)) retryTheme(tab) }}
                mapYears={mapYears}
              />
              {stepNav}
            </div>
            {footer && <div className="territorios-relatorio-rodape">{footer}</div>}
          </div>
          {/* The one MapLibre instance of the report, kept mounted across the tabs. */}
          {/* A region, not an aside: a named aside inside the section's region
              is a complementary landmark that is not top level. */}
          <section className="territorios-relatorio-mapa territorios-no-print" aria-label={UI.mapPanel}>
            <StoryMap
              territory={payload}
              type={type}
              step={tab}
              legendMarker={legendMarker}
              onUnauthorized={onUnauthorized}
              comparator={comparator}
            />
          </section>
        </div>
      )}

      {openSheets && type && payload && recorteId && (
        <SheetDialog
          ready={sheetsSettled(openSheets.steps, sheetLoads)}
          onClose={() => setSheets(null)}
          returnFocusTo={DOWNLOAD_TRIGGER_ID}
        >
          {openSheets.steps.map((step) => (
            <TabSheet
              key={step}
              step={step}
              territory={payload}
              type={type}
              load={isTheme(step) ? sheetLoads[step] : LOADING}
              date={openSheets.date}
              link={sheetPath(openSheets.origin, recorteId, featureId, step)}
              mapYears={mapYears}
              expired={expired}
              onRetry={() => { if (isTheme(step)) retryTheme(step) }}
            />
          ))}
        </SheetDialog>
      )}
    </section>
  )
}
