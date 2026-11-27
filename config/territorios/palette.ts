// Colors of the Territórios story, one place for the charts, the map rasters and
// the map legend, so a color on the map means the same thing in the chart
// beside it. The tab colors come from the report's Figma; the data colors from
// the home's Figma palette (app/globals.css) or darkened from the logo's
// terracotta. tests/config/territoriosPalette.test.ts holds each to its contrast.

import type { StepId } from '@/types/territorios'

/**
 * Accent of each tab of the report, as the handoff gives them (Figma
 * 19591:17345, "Cores por aba"): its icon and title, its big figures and the
 * bars of its charts. Each needs 3:1 on the page for its icon and 24 px title
 * (tests/config/territoriosPalette.test.ts).
 */
export const STEP_COLORS: Record<StepId, string> = {
  // --role-marca-ancora-padrao
  territorio: '#587c22',
  chuva:      '#2f6f82',
  uso:        '#8c6239',
  fogo:       '#c2561f',
  // --role-categorica1-padrao
  estoque:    '#27725b',
  fluxo:      '#4a5d8f',
}

/** The Caatinga reference marker in every comparison chart. */
export const REFERENCE_COLOR = '#001d27'

/**
 * The Caatinga's bar beside the territory's in the stock comparison: the stock
 * green lightened, so the territory's bar stays the one that stands out.
 */
export const PAIR_REFERENCE_COLOR = '#93b8aa'

/** --bg-fundo, the surface the charts and the map legend sit on. */
export const SURFACE_COLOR = '#fefefb'

/**
 * 1 px outline of a mark whose fill sits below 3:1 on the surface (never
 * burned, one fire, the normal rain year, "outros"), so its edge still reads;
 * it is --bg-borda.
 */
export const MARK_OUTLINE_COLOR = '#526f78'

/** Land use groups, on the map and in the chart. */
export const LAND_USE_COLORS = {
  nativa:       '#47651b',
  agropecuaria: '#bf814c',
  urbana:       '#3d4a4f',
  outros:       '#bfcace',
} as const

/**
 * Years with fire 1985-2023, lightest to darkest, in the recurrence chart and
 * on the map. The map leaves "never" transparent: the frequency is masked
 * where nothing ever burned.
 */
export const FIRE_COLORS = {
  never:     '#bfcace',
  once:      '#e0a46b',
  twoToFour: '#c0612b',
  fivePlus:  '#7a2e12',
} as const

/** GFW net flux, two classes on the map. */
export const FLUX_COLORS = {
  removal:  '#367483',
  emission: '#b54c40',
} as const

/** Years of the rain strip, against the territory's own 1985-2024 mean. */
export const RAIN_COLORS = {
  seco:    '#bf814c',
  normal:  '#bfcace',
  chuvoso: '#367483',
} as const
