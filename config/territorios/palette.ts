// Colors of the Territórios story, one place for the charts, the map rasters and
// the map legend, so a color on the map means the same thing in the chart
// beside it. The tab colors come from the report's Figma; the data colors from
// the home's Figma palette (app/globals.css) or darkened from the logo's
// terracotta. tests/config/territoriosPalette.test.ts holds each to its contrast.

import type { StepId, StockPoolKey } from '@/types/territorios'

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
 * The Uso da terra tab's big figures (Figma 19591:12316, 19591:13217): the
 * territory's in the stock green, the Caatinga's in the anchor green, as the
 * frames draw them. The biome alone takes the territory's.
 */
export const LAND_USE_FIGURE_COLORS = {
  here:  '#27725b',
  biome: '#587c22',
} as const

/**
 * The lines of its year-by-year chart (spec, "Charts"): the territory's in
 * the stock green, 3 px, and the Caatinga's dashed in --bg-borda, 2 px. The
 * map and its legend keep LAND_USE_COLORS.nativa.
 */
export const LAND_USE_LINE_COLORS = {
  here:  '#27725b',
  biome: '#526f78',
} as const

/**
 * Years with fire 1985-2023, lightest to darkest, as the Fogo frames draw
 * them (Figma 19591:12454): the recurrence bars, the swatches of their table
 * and the map. The map leaves "never" transparent: the frequency is masked
 * where nothing ever burned.
 */
export const FIRE_COLORS = {
  never:     '#e6eaeb',
  once:      '#f2b36b',
  twoToFour: '#d9702b',
  fivePlus:  '#8f2d0f',
} as const

/**
 * The bars of the yearly burned share and their legend's swatch, the
 * handoff's "Fogo #d9702b" (19591:17345): 3.3:1 on the surface, no outline.
 * The tab's #c2561f reads 4.47:1, enough only for its title, its icon and
 * the big figures; small text in the fire family, which the frames do not
 * draw yet, would take the handoff's "texto #9a4a12".
 */
export const FIRE_YEAR_COLOR = '#d9702b'

/**
 * The Fogo tab's big figures (Figma 19591:12454, 19591:13358): the
 * territory's in the tab's color, the Caatinga's in the anchor green, as the
 * frames draw them. The biome alone takes the territory's.
 */
export const FIRE_FIGURE_COLORS = {
  here:  '#c2561f',
  biome: '#587c22',
} as const

/**
 * The Estoque tab's big figures (Figma 19591:12689, 19591:13583): the total
 * and the territory's stock per hectare in the tab's color, the Caatinga's
 * in the anchor green, as the frames draw them. The biome alone takes the
 * territory's.
 */
export const STOCK_FIGURE_COLORS = {
  here:  '#27725b',
  biome: '#587c22',
} as const

/**
 * The carbon pools of the Estoque tab's composition, as its frames draw them
 * (Figma 19591:12689): the segments of the bar and the swatches of the
 * table. Below-ground biomass and litter read under 3:1 on the page; they
 * sit inside the bar's 1 px outline, and the table's swatches are bordered.
 */
export const STOCK_POOL_COLORS: Record<StockPoolKey, string> = {
  solo:          '#7a5230',
  aerea:         '#2e7554',
  subterranea:   '#8cc084',
  serrapilheira: '#d9b36c',
  madeiraMorta:  '#b0623a',
}

/**
 * GFW net flux, two classes on the map and its legend, as the Fluxo frames
 * draw them (Figma 19591:12828); the borders of the class tags
 * (CLASS_TAG_COLORS) are the same two.
 */
export const FLUX_COLORS = {
  removal:  '#2a8f8f',
  emission: '#c0392b',
} as const

/**
 * The Fluxo tab's figures (Figma 19591:12828, 19591:13723). The balance takes
 * its class tag's text color (CLASS_TAG_COLORS), the ink where neither way
 * won; the tree cover's fill and figure the removal teal, whichever way the
 * flux went, since the bar measures the trees; the cards per hectare the
 * anchor green, as the frames draw them, the territory's taking the emission
 * red where its trees lançaram. The Caatinga's marker on the bar is
 * REFERENCE_COLOR.
 */
export const FLUX_FIGURE_COLORS = {
  neutral: '#001d27',
  cover:   '#1b6464',
  here:    '#587c22',
  biome:   '#587c22',
} as const

/**
 * The rain classes, by the terciles of the territory's own years (spec,
 * "Charts"): the bars of the year-by-year chart, the three bands the year is
 * classed on and the legend's swatches. The map keeps CHIRPS's own ramp.
 */
export const RAIN_COLORS = {
  seco:    '#b8794a',
  normal:  '#8fa3ab',
  chuvoso: '#2f6f82',
} as const

/**
 * The Chuva tab's medium figures (Figma 19591:12116): the two means in the
 * page ink, the year's rank in the anchor green, as the frames draw them. The
 * year's own figure takes its class tag's text color (CLASS_TAG_COLORS).
 */
export const RAIN_FIGURE_COLORS = {
  mean: '#001d27',
  rank: '#587c22',
} as const

/**
 * The Território tab's counters (Figma 19591:12020): the number and the icon
 * of each kind of community, 36 px and 20 px.
 */
export const COUNT_COLORS = {
  indigenous: '#27725b',
  quilombola: '#526f78',
  settlement: '#002b39',
} as const

/**
 * A counter at zero, number and icon (handoff 19591:17345). It reads 2.5:1 on
 * the page, under the 3:1 WCAG asks of large text; kept as the handoff gives
 * it, flagged for review.
 */
export const ZERO_COUNT_COLOR = '#94a6ac'

/** The part of a territory outside the biome in the share bar and its legend, outlined. */
export const SHARE_OUTSIDE_COLOR = '#bfcace'

/** The class tags of the rain and flux cards: 13 px text on a light fill, inside a 1 px border. */
export const CLASS_TAG_COLORS = {
  seco:     { text: '#8f5429', fill: '#f6ece3', border: '#b8794a' },
  normal:   { text: '#3d5560', fill: '#edf1f2', border: '#8fa3ab' },
  chuvoso:  { text: '#1f5a6b', fill: '#e1eef1', border: '#2f6f82' },
  removal:  { text: '#1b6464', fill: '#e0f1f1', border: '#2a8f8f' },
  emission: { text: '#8f2a20', fill: '#f8e5e2', border: '#c0392b' },
} as const
