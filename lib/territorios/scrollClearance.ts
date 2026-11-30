/**
 * How far below the viewport's top an element must sit to be clear of what
 * sticks there: its scroll margin, which territorios-relatorio.css sets to
 * the site header and, on a desktop, the band and the tabs stuck under it,
 * plus the page's scroll padding, should one be set. The two are the offsets
 * `scrollIntoView` honours, so a check against this lands where the scroll
 * does. A value of `auto` counts as 0.
 */
export function topClearance(el: Element): number {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  return padding + margin
}
