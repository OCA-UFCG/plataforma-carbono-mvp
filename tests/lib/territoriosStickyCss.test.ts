import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Reads the Territórios stylesheets as marketingType.test.ts reads
// globals.css: what sticks at the top of the story, and the offsets the map
// and the focus take from it, live in CSS that no rendered test reaches.

// Comments go first: a colon in one ("…the page: the site header") would
// read as a declaration.
const read = (file: string) =>
  readFileSync(path.join(process.cwd(), 'app', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function declarations(body: string): Record<string, string> {
  const props: Record<string, string> = {}
  for (const [, name, value] of body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) {
    props[name] = value.trim()
  }
  return props
}

/** The body of every `@media <query> { … }` block of a sheet, braces matched. */
function mediaBodies(css: string, query: string): string[] {
  const bodies: string[] = []
  const opening = new RegExp(`@media\\s*${escape(query)}\\s*\\{`, 'g')
  for (const match of css.matchAll(opening)) {
    let depth = 1
    let i = match.index + match[0].length
    const start = i
    for (; i < css.length && depth > 0; i++) {
      if (css[i] === '{') depth++
      else if (css[i] === '}') depth--
    }
    bodies.push(css.slice(start, i - 1))
  }
  return bodies
}

/** A rule of the sheet at top level (outside every block). */
function rule(file: string, selector: string): Record<string, string> {
  const match = read(file).match(new RegExp(`(?:^|\\n)${escape(selector)}\\s*\\{([^}]*)\\}`))
  if (!match) throw new Error(`no ${selector} rule in app/${file}`)
  return declarations(match[1])
}

/** The first `selector { … }` inside a `@media <query>` block of the sheet. */
function mediaRule(file: string, query: string, selector: string): Record<string, string> {
  for (const body of mediaBodies(read(file), query)) {
    const match = body.match(new RegExp(`(?:^|\\n)\\s*${escape(selector)}\\s*\\{([^}]*)\\}`))
    if (match) return declarations(match[1])
  }
  throw new Error(`no ${selector} rule under @media ${query} in app/${file}`)
}

describe('the Territórios band stuck at the top', () => {
  it('sticks the block under the site header on a desktop, over the report and under the header and the fullscreen map', () => {
    const props = mediaRule('territorios-relatorio.css', '(min-width: 860px)', '.territorios-topo--fixo')
    expect(props.position).toBe('sticky')
    expect(props.top).toBe('var(--header-height, 0px)')
    // The maps' own controls go up to 3; SiteHeader and the fullscreen map sit at 50.
    expect(Number(props['z-index'])).toBeGreaterThan(3)
    expect(Number(props['z-index'])).toBeLessThan(50)
  })

  it('counts the stuck block in --topo-fixo on a desktop and only the header below 860 px', () => {
    expect(rule('territorios.css', ':root')['--topo-fixo']).toBe('calc(var(--header-height, 0px) + var(--topo-faixa, 0px))')
    expect(mediaRule('territorios.css', '(max-width: 859px)', ':root')['--topo-fixo']).toBe('var(--header-height, 0px)')
  })

  it('keeps a focused control clear of the block, without the report adding its own offset on top', () => {
    expect(
      mediaRule('territorios-relatorio.css', '(min-width: 860px)', 'html:has(.territorios-topo--fixo)')['scroll-padding-top'],
    ).toBe('var(--topo-fixo)')
    expect(mediaRule('territorios-relatorio.css', '(min-width: 860px)', '.territorios-relatorio')['scroll-margin-top']).toBe('0')
  })
})
