// Ordered levels as 100% bars, one per row, each named on its left (Figma
// 19591:12454, "Quantas vezes o fogo atingiu a Paraíba?"): the levels in
// order, lightest first, inside a 1 px outline. The shares are printed in the
// table under it (RecurrenceTable), which is also what a screen reader reads;
// the bars repeat it and are hidden from one.

import '@/app/territorios-graficos.css'

export interface Level {
  key:   string
  name:  string
  color: string
}

export interface LevelsBarProps {
  levels: Level[]
  /** Share (0..100) of each level, by key; a missing key is 0. */
  rows:   { label: string; shares: Record<string, number> }[]
}

function shareOf(shares: Record<string, number>, key: string): number {
  const pct = shares[key]
  return Number.isFinite(pct) && pct > 0 ? pct : 0
}

export default function LevelsBar({ levels, rows }: LevelsBarProps) {
  return (
    // .tg-graphic keeps the data colors in a forced-colors theme.
    <div className="tg-levels tg-graphic" aria-hidden="true">
      {rows.map((row) => (
        <div key={row.label} className="tg-levels-row">
          <span className="tg-levels-name">{row.label}</span>
          <div className="tg-levels-bar">
            {levels.map((level) => {
              const pct = shareOf(row.shares, level.key)
              return pct > 0 && <span key={level.key} className="tg-levels-seg" style={{ background: level.color, flexGrow: pct }} />
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
