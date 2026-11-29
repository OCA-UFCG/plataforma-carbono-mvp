// The carbon pools of the Fourth National Inventory as the Estoque tab of the
// Territórios report lists them (Figma 19591:12689, "Onde está o carbono?"):
// the soil first, then the parts of the vegetation, in the frame's order.
//
// Each pool is read from the stock report by its band, the one the stock
// layer's `stocks.pools` of config/mapa/layers.json declares; the report's own
// label is not read, since the biome's precomputed answer still names the two
// biomass pools "acima" and "abaixo do solo".

import { STOCK_POOL_COLORS } from '@/config/territorios/palette'
import type { StockPoolKey } from '@/types/territorios'

export interface StockPoolDef {
  key:   StockPoolKey
  /** Band of the inventory raster (config/mapa/layers.json, "stocks"). */
  band:  string
  label: string
  color: string
}

export const STOCK_POOLS: StockPoolDef[] = [
  { key: 'solo',          band: 'b6', label: 'Carbono orgânico do solo', color: STOCK_POOL_COLORS.solo },
  { key: 'aerea',         band: 'b2', label: 'Biomassa aérea',           color: STOCK_POOL_COLORS.aerea },
  { key: 'subterranea',   band: 'b3', label: 'Biomassa subterrânea',     color: STOCK_POOL_COLORS.subterranea },
  { key: 'serrapilheira', band: 'b5', label: 'Serrapilheira',            color: STOCK_POOL_COLORS.serrapilheira },
  { key: 'madeiraMorta',  band: 'b4', label: 'Madeira morta',            color: STOCK_POOL_COLORS.madeiraMorta },
]
