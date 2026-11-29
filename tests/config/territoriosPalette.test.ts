import { describe, expect, it } from 'vitest'
import { contrast, hexToRgb, rgbToHex } from '@/lib/color'
import {
  CLASS_TAG_COLORS,
  COUNT_COLORS,
  FIRE_COLORS,
  FIRE_FIGURE_COLORS,
  FIRE_YEAR_COLOR,
  FLUX_COLORS,
  FLUX_FIGURE_COLORS,
  LAND_USE_COLORS,
  LAND_USE_FIGURE_COLORS,
  LAND_USE_LINE_COLORS,
  MARK_OUTLINE_COLOR,
  RAIN_COLORS,
  RAIN_FIGURE_COLORS,
  REFERENCE_COLOR,
  SHARE_OUTSIDE_COLOR,
  STEP_COLORS,
  STOCK_FIGURE_COLORS,
  STOCK_POOL_COLORS,
  SURFACE_COLOR,
  ZERO_COUNT_COLOR,
} from '@/config/territorios/palette'

// The Territórios colors are read by people who never open the WebSIG, on a
// phone, sometimes printed. Contrast is WCAG 2.1; distance is CIEDE2000 in
// CIELAB (D65), also after simulating protanopia and deuteranopia with
// Machado, Oliveira & Fernandes (2009) at severity 1.0.
//
// Thresholds, in CIEDE2000 units (about 1 is a just noticeable difference
// side by side, about 2 between separate patches):
// - 15 between classes with no order (rain, land use, flux, never burned
//   against one fire), in every vision: each has to be named from a small
//   patch on the map or in a legend, far from its neighbor.
// - 8 between neighboring fire classes in normal vision and 7 under color
//   vision deficiency: the classes also step down in lightness, which the
//   simulations keep, and every share is written in the legend.

const linear = (v: number) => {
  const s = v / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const gamma = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

// CIELAB and CIEDE2000 as written out by Sharma, Wu and Dalal (2005).
function lab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(linear)
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}

function deltaE2000(hex1: string, hex2: string): number {
  const [L1, a1, b1] = lab(hex1)
  const [L2, a2, b2] = lab(hex2)
  const rad = Math.PI / 180
  const Cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)))
  const a1p = a1 * (1 + G)
  const a2p = a2 * (1 + G)
  const C1p = Math.hypot(a1p, b1)
  const C2p = Math.hypot(a2p, b2)
  const h1p = (Math.atan2(b1, a1p) / rad + 360) % 360
  const h2p = (Math.atan2(b2, a2p) / rad + 360) % 360
  const dL = L2 - L1
  const dC = C2p - C1p
  let dh = h2p - h1p
  if (C1p * C2p === 0) dh = 0
  else if (dh > 180) dh -= 360
  else if (dh < -180) dh += 360
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh * rad) / 2)
  const Lb = (L1 + L2) / 2
  const Cbp = (C1p + C2p) / 2
  let hb = h1p + h2p
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hb += h1p + h2p < 360 ? 360 : -360
    hb /= 2
  }
  const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad)
    + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad)
  const dTheta = 30 * Math.exp(-(((hb - 275) / 25) ** 2))
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7))
  const Sl = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2)
  const Sc = 1 + 0.045 * Cbp
  const Sh = 1 + 0.015 * Cbp * T
  const Rt = -Math.sin(2 * dTheta * rad) * Rc
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh))
}

type Vision = 'normal' | 'protanopia' | 'deuteranopia'

const MACHADO: Record<Exclude<Vision, 'normal'>, number[][]> = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
}

function seen(hex: string, vision: Vision): string {
  if (vision === 'normal') return hex
  const v = hexToRgb(hex).map(linear)
  const clamp = (c: number) => Math.max(0, Math.min(1, c))
  const [r, g, b] = MACHADO[vision].map((row) => gamma(clamp(row[0] * v[0] + row[1] * v[1] + row[2] * v[2])))
  return rgbToHex([r, g, b])
}

const VISIONS: Vision[] = ['normal', 'protanopia', 'deuteranopia']

/** Every pair whose distance falls below `min` in any vision, for a readable failure. */
function closePairs(pairs: [string, string, string, string][], min: (v: Vision) => number): string[] {
  const out: string[] = []
  for (const [nameA, a, nameB, b] of pairs) {
    for (const v of VISIONS) {
      const d = deltaE2000(seen(a, v), seen(b, v))
      if (d < min(v)) out.push(`${nameA}/${nameB} ${v} ${d.toFixed(1)}`)
    }
  }
  return out
}

function allPairs(set: Record<string, string>): [string, string, string, string][] {
  const keys = Object.keys(set)
  return keys.flatMap((a, i) => keys.slice(i + 1).map((b): [string, string, string, string] => [a, set[a], b, set[b]]))
}

// Fire classes that burned, from one year to five or more; "never" is grey and
// sits outside the ramp.
const FIRE_RAMP = [FIRE_COLORS.once, FIRE_COLORS.twoToFour, FIRE_COLORS.fivePlus]
const FIRE_NAMES = ['1 vez', '2 a 4 vezes', '5 vezes ou mais']

// Fills below 3:1 on the surface, never set on it without an edge in
// MARK_OUTLINE_COLOR: a swatch, a yearly bar or a share bar's part takes an
// inset outline (outlineOf), the recurrence bar's levels sit inside the bar's
// 1 px outline, the table's and the map legend's swatches are bordered.
// Listed by hand so that a new color falling below 3:1 fails here.
const OUTLINED = new Set<string>([
  FIRE_COLORS.never,
  FIRE_COLORS.once,
  RAIN_COLORS.normal,
  LAND_USE_COLORS.outros,
  SHARE_OUTSIDE_COLOR,
  // Inside the composition bar's outline, and bordered as the table's swatches.
  STOCK_POOL_COLORS.subterranea,
  STOCK_POOL_COLORS.serrapilheira,
])

describe('Territórios palette', () => {
  it('takes the tab colors of the handoff', () => {
    // Figma 19591:17345, "Cores por aba".
    expect(STEP_COLORS).toEqual({
      territorio: '#587c22',
      chuva:      '#2f6f82',
      uso:        '#8c6239',
      fogo:       '#c2561f',
      estoque:    '#27725b',
      fluxo:      '#4a5d8f',
    })
  })

  it('reads each tab color at 3:1 on the page', () => {
    // Icons and 24 px titles: large text and graphics, which WCAG holds to 3:1.
    for (const [step, color] of Object.entries(STEP_COLORS)) {
      expect(contrast(color, SURFACE_COLOR), `${step} on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  it('draws the Caatinga marker at text contrast', () => {
    expect(contrast(REFERENCE_COLOR, SURFACE_COLOR)).toBeGreaterThanOrEqual(4.5)
  })

  it('takes the counter, zero and class tag colors of the handoff', () => {
    // Figma 19591:17345 and the components of 19591:11849.
    expect(COUNT_COLORS).toEqual({ indigenous: '#27725b', quilombola: '#526f78', settlement: '#002b39' })
    expect(ZERO_COUNT_COLOR).toBe('#94a6ac')
    expect(CLASS_TAG_COLORS).toEqual({
      seco:     { text: '#8f5429', fill: '#f6ece3', border: '#b8794a' },
      normal:   { text: '#3d5560', fill: '#edf1f2', border: '#8fa3ab' },
      chuvoso:  { text: '#1f5a6b', fill: '#e1eef1', border: '#2f6f82' },
      removal:  { text: '#1b6464', fill: '#e0f1f1', border: '#2a8f8f' },
      emission: { text: '#8f2a20', fill: '#f8e5e2', border: '#c0392b' },
    })
  })

  it('takes the rain classes and the rain figures of the handoff', () => {
    // The spec's "Charts", and the cards of Figma 19591:12116.
    expect(RAIN_COLORS).toEqual({ seco: '#b8794a', normal: '#8fa3ab', chuvoso: '#2f6f82' })
    expect(RAIN_FIGURE_COLORS).toEqual({ mean: '#001d27', rank: '#587c22' })
  })

  it('reads the rain figures at 3:1 on the page, and each rain class number at text contrast', () => {
    // 36 px bold numbers: large text.
    for (const [name, color] of Object.entries(RAIN_FIGURE_COLORS)) {
      expect(contrast(color, SURFACE_COLOR), `${name} on the page`).toBeGreaterThanOrEqual(3)
    }
    // The year's figure takes its class tag's text color, and the summary's 20 px value too.
    for (const kind of ['seco', 'normal', 'chuvoso'] as const) {
      expect(contrast(CLASS_TAG_COLORS[kind].text, SURFACE_COLOR), kind).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('takes the land use figures and lines of the frames', () => {
    // Figma 19591:12316: the territory's number and line in the stock green,
    // the Caatinga's number in the anchor green and its dashed line in the border grey.
    expect(LAND_USE_FIGURE_COLORS).toEqual({ here: '#27725b', biome: '#587c22' })
    expect(LAND_USE_LINE_COLORS).toEqual({ here: '#27725b', biome: '#526f78' })
  })

  it('reads the land use figures and lines at 3:1 on the page', () => {
    // 56 px bold numbers, and lines of 3 and 2 px: large text and graphics.
    for (const [name, color] of Object.entries({ ...LAND_USE_FIGURE_COLORS, ...LAND_USE_LINE_COLORS })) {
      expect(contrast(color, SURFACE_COLOR), `${name} on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  it('takes the fire classes, the yearly bars and the fire figures of the frames', () => {
    // Figma 19591:12454: the recurrence bars, the table's swatches and the
    // map's legend; the handoff's "Fogo #d9702b" for the yearly bars; the
    // territory's number in the tab's color, the Caatinga's in the anchor green.
    expect(FIRE_COLORS).toEqual({ never: '#e6eaeb', once: '#f2b36b', twoToFour: '#d9702b', fivePlus: '#8f2d0f' })
    expect(FIRE_YEAR_COLOR).toBe('#d9702b')
    expect(FIRE_FIGURE_COLORS).toEqual({ here: '#c2561f', biome: '#587c22' })
  })

  it('reads the fire bars and figures at 3:1 on the page', () => {
    // The bars need no outline; the 56 px bold numbers are large text.
    for (const [name, color] of Object.entries({ bars: FIRE_YEAR_COLOR, ...FIRE_FIGURE_COLORS })) {
      expect(contrast(color, SURFACE_COLOR), `${name} on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  it('takes the stock figures and the pool colors of the frames', () => {
    // Figma 19591:12689: the total's and the territory's number in the tab's
    // color, the Caatinga's in the anchor green; the composition bar and the
    // table's swatches in the frame's pool colors.
    expect(STOCK_FIGURE_COLORS).toEqual({ here: '#27725b', biome: '#587c22' })
    expect(STOCK_POOL_COLORS).toEqual({
      solo:          '#7a5230',
      aerea:         '#2e7554',
      subterranea:   '#8cc084',
      serrapilheira: '#d9b36c',
      madeiraMorta:  '#b0623a',
    })
  })

  it('reads the stock figures at 3:1 on the page', () => {
    // 56 px bold numbers: large text.
    for (const [name, color] of Object.entries(STOCK_FIGURE_COLORS)) {
      expect(contrast(color, SURFACE_COLOR), `${name} on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  it('takes the flux classes and the flux figures of the frames', () => {
    // Figma 19591:12828: the map legend's two classes, the borders of the
    // class tags; the tree cover's fill and figure in the removal teal; the
    // cards per hectare in the anchor green.
    expect(FLUX_COLORS).toEqual({ removal: '#2a8f8f', emission: '#c0392b' })
    expect(FLUX_FIGURE_COLORS).toEqual({ neutral: '#001d27', cover: '#1b6464', here: '#587c22', biome: '#587c22' })
  })

  it('reads the flux figures and the tree cover bar at 3:1 on the page, and the balance\'s classes at text contrast', () => {
    // 66 and 56 px bold numbers, the bar's 22 px bold figure and its 31 px
    // fill: large text and graphics. The balance takes its tag's text color.
    for (const [name, color] of Object.entries(FLUX_FIGURE_COLORS)) {
      expect(contrast(color, SURFACE_COLOR), `${name} on the page`).toBeGreaterThanOrEqual(3)
    }
    for (const kind of ['removal', 'emission'] as const) {
      expect(contrast(CLASS_TAG_COLORS[kind].text, SURFACE_COLOR), kind).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('reads each counter at 3:1 on the page', () => {
    // A 36 px bold number and a 20 px icon: large text and graphics.
    for (const [kind, color] of Object.entries(COUNT_COLORS)) {
      expect(contrast(color, SURFACE_COLOR), `${kind} on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  it('reads each class tag at text contrast on its own fill', () => {
    // 13 px text.
    for (const [kind, { text, fill }] of Object.entries(CLASS_TAG_COLORS)) {
      expect(contrast(text, fill), `${kind} tag`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps every chart mark at 3:1 on the surface, or outlines it at 3:1', () => {
    const marks = { ...FIRE_COLORS, ...FLUX_COLORS, ...LAND_USE_COLORS, ...RAIN_COLORS, ...STOCK_POOL_COLORS, shareOutside: SHARE_OUTSIDE_COLOR }
    for (const [name, color] of Object.entries(marks)) {
      const ratio = contrast(color, SURFACE_COLOR)
      if (OUTLINED.has(color)) expect(ratio, `${name} ${color} is listed as outlined`).toBeLessThan(3)
      else expect(ratio, `${name} ${color} on the surface`).toBeGreaterThanOrEqual(3)
    }
    expect(contrast(MARK_OUTLINE_COLOR, SURFACE_COLOR)).toBeGreaterThanOrEqual(3)
  })

  it('darkens the fire ramp from one year to five or more', () => {
    const lightness = FIRE_RAMP.map((color) => lab(color)[0])
    for (let i = 1; i < lightness.length; i++) expect(lightness[i]).toBeLessThan(lightness[i - 1])
  })

  it('separates neighboring fire classes', () => {
    const neighbors = FIRE_RAMP.slice(0, -1).map((color, i): [string, string, string, string] =>
      [FIRE_NAMES[i], color, FIRE_NAMES[i + 1], FIRE_RAMP[i + 1]])
    expect(closePairs(neighbors, (v) => (v === 'normal' ? 8 : 7))).toEqual([])
  })

  it('separates the never-burned area from one fire', () => {
    expect(closePairs([['nunca', FIRE_COLORS.never, '1 vez', FIRE_COLORS.once]], () => 15)).toEqual([])
  })

  it('separates every pair of rain, land use and flux classes', () => {
    const pairs = [...allPairs(RAIN_COLORS), ...allPairs(LAND_USE_COLORS), ...allPairs(FLUX_COLORS)]
    expect(closePairs(pairs, () => 15)).toEqual([])
  })
})
