import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// The Fogo and Estoque marks are empty spans that only CSS gives a size:
// LevelsBar's and CompositionBar's segments carry nothing but a background and
// a flex-grow, the tables' swatches nothing but a background. Without the
// rules below they render 0 × 0 and both charts vanish, while every markup
// test still passes. That happened when the Fluxo tab's PairBars replaced
// ComparisonBar's CSS (2b064af): the cut took these blocks with it, and only
// the forced-colors and A4 sheet overrides were left.

const APP = path.join(process.cwd(), 'app')

/** Every Territórios stylesheet, comments stripped. */
function territoriosCss(): string {
  return readdirSync(APP)
    .filter((name) => /^territorios.*\.css$/.test(name))
    .map((name) => readFileSync(path.join(APP, name), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

interface Rule {
  selectors: string[]
  body:      string
}

/**
 * The rules outside any at-rule: what the screen draws by default, not the
 * print, forced-colors or narrow-width overrides.
 */
function topLevelRules(css: string): Rule[] {
  const rules: Rule[] = []
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open === -1) break
    const prelude = css.slice(i, open).trim()
    let depth = 1
    let close = open + 1
    while (depth > 0 && close < css.length) {
      if (css[close] === '{') depth++
      else if (css[close] === '}') depth--
      close++
    }
    if (!prelude.startsWith('@')) {
      rules.push({ selectors: prelude.split(',').map((s) => s.trim()), body: css.slice(open + 1, close - 1) })
    }
    i = close
  }
  return rules
}

/** The declarations of every top-level rule that styles the class on its own, merged in source order. */
function declarationsOf(className: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const rule of topLevelRules(territoriosCss())) {
    if (!rule.selectors.includes(`.${className}`)) continue
    for (const declaration of rule.body.split(';')) {
      const colon = declaration.indexOf(':')
      if (colon === -1) continue
      found[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim()
    }
  }
  return found
}

const LENGTH = /^\d+(\.\d+)?(px|rem|em)$/

describe('Territórios chart styles', () => {
  it('lays out the fire recurrence rows, each name beside its bar', () => {
    expect(declarationsOf('tg-levels')).toMatchObject({ display: 'grid' })
  })

  it.each(['tg-levels-bar', 'tg-composition-bar'])('gives %s a height and lays its segments in a row', (className) => {
    const bar = declarationsOf(className)
    expect(bar.display).toBe('flex')
    expect(bar.height).toMatch(LENGTH)
  })

  it.each(['tg-levels-seg', 'tg-composition-seg'])('keeps a %s of any share in sight', (className) => {
    expect(declarationsOf(className)['min-width']).toMatch(LENGTH)
  })

  it('spreads the recurrence and composition tables across the column', () => {
    expect(declarationsOf('territorios-tabela')).toMatchObject({ width: '100%', 'border-collapse': 'collapse' })
  })

  it('draws each table row\'s color swatch', () => {
    const swatch = declarationsOf('territorios-tabela-amostra')
    expect(swatch.display).toBe('inline-block')
    expect(swatch.width).toMatch(LENGTH)
    expect(swatch.height).toMatch(LENGTH)
  })
})
