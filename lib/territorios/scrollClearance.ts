/**
 * How far below the viewport's top an element must sit to be clear of what
 * sticks there: the page's scroll padding, which clears the band and the tabs
 * stuck on a desktop, plus the element's own scroll margin, which clears the
 * site header on a narrow screen (territorios-relatorio.css). The two are the
 * offsets `scrollIntoView` honours, so a check against this lands where the
 * scroll does. A value of `auto` counts as 0.
 */
export function topClearance(el: Element): number {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  return padding + margin
}
