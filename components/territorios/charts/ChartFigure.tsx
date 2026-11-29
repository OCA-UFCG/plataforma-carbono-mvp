// Shared frame and helpers of the Territórios charts. Every chart is a
// <figure> whose visually hidden caption is its accessible text; the drawing,
// whose labels only repeat that text, is hidden from screen readers.

import type { CSSProperties, ReactNode } from 'react'
import { contrast } from '@/lib/color'
import { MARK_OUTLINE_COLOR, SURFACE_COLOR } from '@/config/territorios/palette'
import { formatPercent } from '@/lib/territorios/storyValues'
import '@/app/territorios-graficos.css'

export function ChartFigure({ description, className, children }: {
  description: string
  className?:  string
  children:    ReactNode
}) {
  return (
    <figure className={className ? `tg-chart ${className}` : 'tg-chart'}>
      <figcaption className="tg-sr">{description}</figcaption>
      <div className="tg-graphic" aria-hidden="true">{children}</div>
    </figure>
  )
}

/** Inset outline for a fill below 3:1 on the surface (WCAG 1.4.11); none otherwise. */
export function outlineOf(fill: string): string | undefined {
  return contrast(fill, SURFACE_COLOR) < 3 ? `inset 0 0 0 1px ${MARK_OUTLINE_COLOR}` : undefined
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Position of a value on a 0..max scale, in percent; a value past either end sits on it. */
export function scalePct(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0
  return round2(Math.min(Math.max(value / max, 0), 1) * 100)
}

/**
 * The box that centres a label on a spot of its row: as wide as twice the
 * spot's distance from the nearer end, against that end. A label wider than
 * its box stays at that end instead of leaving the row (the box's `safe
 * center`, territorios-graficos.css), whatever the value, 0 and the maximum
 * included; in the right half the box runs backwards, so that end is its start.
 */
export function centeredAt(pct: number): CSSProperties {
  return pct <= 50
    ? { width: `${round2(pct * 2)}%` }
    : { marginLeft: `${round2(pct * 2 - 100)}%`, width: `${round2(200 - pct * 2)}%`, flexDirection: 'row-reverse' }
}

/** Custom properties for the stylesheet, which does the clamping with them. */
export function cssVars(vars: Record<`--${string}`, string>): CSSProperties {
  return vars as CSSProperties
}

/**
 * A share (0..100) as the charts print it, rounded as the sentence beside
 * them: "40%", "2,5%", "< 0,1%" for a positive share below 0,1, "0%". Adapted
 * from `percentShort` in lib/mapa/results/format.ts (commit c5eab2a, branch
 * feat/resultados-por-camada).
 */
export function formatShare(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return '0%'
  if (pct < 0.1) return '< 0,1%'
  return formatPercent(Math.min(pct, 100))
}
