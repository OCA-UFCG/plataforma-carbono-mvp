// Where a territory's carbon is (Figma 19591:12689, 19591:13583, "Onde está
// o carbono?"): one bar 22 high inside a 1 px outline, a segment per pool as
// wide as its share, and the table under it with each pool's swatch, its
// share of the stock and its tonnes. The table is what a screen reader
// reads; the bar repeats it for the eye and is hidden from one.
//
// The table's look is the report's, `territorios-tabela`, which the Fogo
// tab's recurrence shares (spec, "Tables").

import { CHART_SCRIPT } from '@/config/territorios/storyScript'
import '@/app/territorios-graficos.css'

export interface CompositionRow {
  key:    string
  /** "Carbono orgânico do solo". */
  label:  string
  /** The segment and the swatch. */
  color:  string
  /** Share (0..100) the segment is drawn at. */
  pct:    number
  /** As the table prints it: "53%", "< 0,1%". */
  share:  string
  /** As the table prints it: "124 milhões", "742 mil". */
  tonnes: string
}

export default function CompositionBar({ rows }: { rows: CompositionRow[] }) {
  return (
    // .tg-graphic keeps the data colors in a forced-colors theme.
    <div className="tg-composition-bar tg-graphic" aria-hidden="true">
      {rows.map((row) => (Number.isFinite(row.pct) && row.pct > 0) && (
        <span key={row.key} className="tg-composition-seg" style={{ background: row.color, flexGrow: row.pct }} />
      ))}
    </div>
  )
}

export function CompositionTable({ rows, labelledBy }: {
  rows:        CompositionRow[]
  /** Id of the heading that names the table ("Onde está o carbono?"). */
  labelledBy?: string
}) {
  const t = CHART_SCRIPT.estoque
  return (
    <table className="territorios-tabela territorios-tabela--composicao" aria-labelledby={labelledBy}>
      <thead>
        {/* The corner is a plain cell: an empty header would name nothing. */}
        <tr><td />
          <th scope="col">{t.shareHeader}</th>
          <th scope="col">{t.tonnesHeader}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row"><span className="territorios-tabela-amostra" style={{ background: row.color }} />{row.label}</th>
            <td>{row.share}</td>
            <td>{row.tonnes}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
