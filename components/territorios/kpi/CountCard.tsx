// A counter of communities inside the territory (Figma 19591:11849, "Card KPI
// ícone"): the kind's icon and label, the count, and a sentence. At zero the
// number and the icon turn grey and the sentence stays plural ("0 terras
// indígenas"); one reads in the singular.

import '@/app/territorios-kpi.css'
import { COUNT_COLORS, ZERO_COUNT_COLOR } from '@/config/territorios/palette'
import { TERRITORY_SCRIPT } from '@/config/territorios/storyScript'
import { numero } from '@/lib/mapa/format'

export interface CountCardProps {
  kind:  'indigenous' | 'quilombola' | 'settlement'
  count: number
  /** Where they were counted: "no município", "na área analisada". */
  scope: string
}

export default function CountCard({ kind, count, scope }: CountCardProps) {
  const words = TERRITORY_SCRIPT.communities[kind]
  const zero = count === 0
  const color = zero ? ZERO_COUNT_COLOR : COUNT_COLORS[kind]
  return (
    <div className={`territorios-kpi territorios-kpi--count${zero ? ' territorios-kpi--zero' : ''}`}>
      <div className="territorios-kpi-cabecalho">
        <span className={`territorios-kpi-icone territorios-kpi-icone--${kind}`} aria-hidden="true" style={{ color }} />
        <p className="territorios-kpi-rotulo">{words.label}</p>
      </div>
      <p className="territorios-kpi-valor" style={{ color }}>{numero(count, 0)}</p>
      <p className="territorios-kpi-legenda">{`${count === 1 ? words.one : words.many} ${scope}`}</p>
    </div>
  )
}
