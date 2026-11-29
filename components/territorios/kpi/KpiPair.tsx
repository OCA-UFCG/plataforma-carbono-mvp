// The territory's large card beside the Caatinga's (Figma 19591:12316,
// 19591:12454): one row whose two cards share its width and its height, or
// one card alone across it, as on the biome itself. The Uso da terra and Fogo
// tabs set their pairs with it; each card brings its own color.

import KpiCard from './KpiCard'

export interface KpiPairCard {
  /** Tells the cards apart: "here", "biome". */
  key:      string
  /** Uppercase on screen, by CSS. */
  label:    string
  /** Formatted pt-BR: "57", "9,5", "< 0,1". */
  value:    string
  unit?:    string
  caption?: string
  /** The number's color. */
  color:    string
}

export default function KpiPair({ cards }: { cards: KpiPairCard[] }) {
  return (
    <div className="territorios-kpi-linha">
      {cards.map((card) => (
        <KpiCard
          key={card.key}
          size="large"
          label={card.label}
          value={card.value}
          unit={card.unit}
          caption={card.caption}
          color={card.color}
        />
      ))}
    </div>
  )
}
