// The share of the area per number of years with fire, the territory's beside
// the Caatinga's (Figma 19591:12454, 19591:13358): a class per row, its
// swatch and its name, then the shares. The recurrence bars over it repeat
// these figures for the eye; this table is what a screen reader reads.
//
// Its look is the report's table, `territorios-tabela`, which the Estoque
// tab's composition shares (spec, "Tables").

import { formatShare } from './ChartFigure'
import { CHART_SCRIPT } from '@/config/territorios/storyScript'
import '@/app/territorios-graficos.css'

export interface RecurrenceRow {
  /** "Nunca queimou", "1 vez". */
  label:     string
  /** The swatch, the class's color in the bars and on the map. */
  color:     string
  /** Share (0..100) of the territory. */
  here:      number
  /** Share (0..100) of the Caatinga; null leaves its column out. */
  reference: number | null
}

export interface RecurrenceTableProps {
  rows:        RecurrenceRow[]
  /** The territory's column: "Paraíba", or "Caatinga" on the biome itself. */
  hereLabel:   string
  /** Id of the heading that names the table ("Quantas vezes o fogo atingiu a Paraíba?"). */
  labelledBy?: string
}

export default function RecurrenceTable({ rows, hereLabel, labelledBy }: RecurrenceTableProps) {
  const withReference = rows.some((row) => row.reference !== null)
  return (
    <table className="territorios-tabela" aria-labelledby={labelledBy}>
      <thead>
        {/* The corner is a plain cell: an empty header would name nothing. */}
        <tr><td />
          <th scope="col">{hereLabel}</th>
          {withReference && <th scope="col">{CHART_SCRIPT.biome}</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row"><span className="territorios-tabela-amostra" style={{ background: row.color }} />{row.label}</th>
            <td>{formatShare(row.here)}</td>
            {withReference && <td>{row.reference === null ? '' : formatShare(row.reference)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
