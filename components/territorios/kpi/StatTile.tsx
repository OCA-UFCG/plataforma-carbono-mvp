// A figure on a grey tile, without a border (Figma 19591:12020, "6,1%" and
// "5º"): the value over the words after it. Tiles of a row share its width.

import '@/app/territorios-kpi.css'

export interface StatTileProps {
  value: string
  text:  string
}

export default function StatTile({ value, text }: StatTileProps) {
  return (
    <div className="territorios-kpi-tile">
      <p className="territorios-kpi-tile-valor">{value}</p>
      <p className="territorios-kpi-tile-texto">{text}</p>
    </div>
  )
}
