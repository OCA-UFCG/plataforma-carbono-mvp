import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { topClearance } from '@/lib/territorios/scrollClearance'

// The node environment has no layout: <html> and the report are stand-ins
// whose computed styles the test sets, as the stylesheets would on a desktop
// (the page's padding clears the stuck block) and below 860 px (the report's
// own margin clears the site header).

const html = {} as Element
const report = {} as Element
let styles: Map<Element, Partial<CSSStyleDeclaration>>

const saved = { document: globalThis.document, getComputedStyle: globalThis.getComputedStyle }

beforeEach(() => {
  styles = new Map()
  Object.assign(globalThis, {
    document: { documentElement: html },
    getComputedStyle: (el: Element) => styles.get(el) ?? {},
  })
})

afterEach(() => {
  Object.assign(globalThis, saved)
})

describe('topClearance', () => {
  it('adds the page\'s scroll padding to the element\'s scroll margin', () => {
    styles.set(html, { scrollPaddingTop: '271px' })
    styles.set(report, { scrollMarginTop: '0px' })
    expect(topClearance(report)).toBe(271)
  })

  it('falls back to the element\'s margin where the page has no padding', () => {
    styles.set(html, { scrollPaddingTop: 'auto' })
    styles.set(report, { scrollMarginTop: '76px' })
    expect(topClearance(report)).toBe(76)
  })
})
