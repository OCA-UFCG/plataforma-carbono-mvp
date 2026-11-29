// How the report names its territory: bare, as a title, with its article ("a
// Paraíba") and after "de" ("da Paraíba"), and where its figures were measured
// ("na parte analisada", "no município"). The words live in
// config/territorios/storyScript.ts; this module picks them.

import { clippedToBiome, type TerritoryType } from '@/config/territorios/story'
import {
  FEMININE_TYPES,
  SHEET_SCRIPT,
  STATE_ARTICLE,
  STATE_DEMONYM,
  STATE_LOCATIVE,
  STATE_NAMES,
  TERRITORY_SCRIPT,
} from '@/config/territorios/storyScript'
import { displayName } from '@/lib/territorios/featureIds'
import { formatPercent } from '@/lib/territorios/storyValues'
import type { TerritoryPayload } from '@/types/territorios'

export interface TerritoryNames {
  /** "Paraíba", "Campina Grande": displayName, without the state. */
  name:  string
  /** "Paraíba", "Campina Grande (PB)", as bandTitle(); "Caatinga" for the bioma, whose band keeps "Bioma Caatinga". */
  title: string
  /** "a Paraíba", "o Ceará", "Pernambuco", "Campina Grande". */
  the:   string
  /** "da Paraíba", "do Ceará", "de Pernambuco", "de Campina Grande". */
  of:    string
}

const UF_BY_NAME = new Map(Object.entries(STATE_NAMES).map(([uf, name]) => [name, uf]))

function isBioma(type: TerritoryType): boolean {
  return type.id === 'bioma'
}

/** "a Paraíba" and "da Paraíba"; a state the table does not know reads bare. */
function withArticle(name: string, article: 'a' | 'o' | null | undefined): Pick<TerritoryNames, 'the' | 'of'> {
  if (!article) return { the: name, of: `de ${name}` }
  return { the: `${article} ${name}`, of: `d${article} ${name}` }
}

/**
 * The UF of a state's own payload. Its name decides, through STATE_NAMES; its
 * `context`, the layer's state abbreviation, where the name is not in the table.
 */
function stateUf(territory: TerritoryPayload): string | undefined {
  return UF_BY_NAME.get(displayName(territory.featureName)) ?? territory.context
}

export function territoryNames(territory: TerritoryPayload, type: TerritoryType): TerritoryNames {
  if (isBioma(type)) {
    const { name, the, of } = TERRITORY_SCRIPT.biome
    return { name, title: name, the, of }
  }
  const name = displayName(territory.featureName)
  const title = bandTitle(territory, type)
  if (type.id !== 'estado') return { name, title, the: name, of: `de ${name}` }
  const uf = stateUf(territory)
  return { name, title, ...withArticle(name, uf ? STATE_ARTICLE[uf] : null) }
}

/**
 * The band's title, as the band has always shown it: "Paraíba", "Campina
 * Grande (PB)". The bioma keeps its feature's own name, "Bioma Caatinga",
 * where territoryNames() says "Caatinga": the redesign does not draw its band.
 */
export function bandTitle(territory: TerritoryPayload, type: TerritoryType): string {
  return TERRITORY_SCRIPT.title(territory.featureName, type.id === 'estado' ? undefined : territory.context)
}

/**
 * Whether a share reads as the whole territory. A share that prints as 100%
 * counts as whole, so the band never says "100% dentro da Caatinga" beside the
 * same 100% the Território tab prints: 33 municipalities hold 99,5 to 99,9%.
 */
function wholeInside(sharePct: number): boolean {
  return formatPercent(sharePct) === formatPercent(100)
}

/** A clipped type with part of it outside the biome; never true for a municipality (kept whole) or the bioma. */
export function isPartial(territory: TerritoryPayload, type: TerritoryType): boolean {
  const share = territory.caatingaSharePct
  if (isBioma(type) || !clippedToBiome(type) || share === null) return false
  return !wholeInside(share)
}

/**
 * Whether every figure of the territory was measured inside the biome, so a
 * text may say "dentro da Caatinga": a type clipped to it, or a municipality
 * wholly inside. A municipality crossing the edge is measured whole, and the
 * bioma is the biome itself.
 */
export function measuredInsideBiome(territory: TerritoryPayload, type: TerritoryType): boolean {
  if (isBioma(type)) return false
  if (clippedToBiome(type)) return true
  return territory.caatingaSharePct !== null && wholeInside(territory.caatingaSharePct)
}

/**
 * The legend of the territory's fill, on the Território tab's map and on the
 * A4 sheets' outline (Figma 19591:12020, 19591:15361): "Dentro da Caatinga
 * (analisada)" where every figure was measured inside the biome, "Área
 * analisada" for the bioma and a municipality crossing its edge.
 */
export function analysedAreaLabel(territory: TerritoryPayload, type: TerritoryType): string {
  return measuredInsideBiome(territory, type) ? SHEET_SCRIPT.insideBiome : SHEET_SCRIPT.analysed
}

/** "na parte analisada" when partial, else "no município", "no estado", "na terra indígena", "no território quilombola", "no assentamento", "no bioma". */
export function scopePhrase(territory: TerritoryPayload, type: TerritoryType): string {
  if (isPartial(territory, type)) return TERRITORY_SCRIPT.scope.partial
  return TERRITORY_SCRIPT.scope.whole(type.unitLabel.toLocaleLowerCase('pt-BR'), FEMININE_TYPES.has(type.id))
}

/** scopePhrase() after "de": "da parte analisada" when partial, else "do município", "da terra indígena", "do bioma". */
export function scopeOfPhrase(territory: TerritoryPayload, type: TerritoryType): string {
  if (isPartial(territory, type)) return TERRITORY_SCRIPT.scope.partialOf
  return TERRITORY_SCRIPT.scope.wholeOf(type.unitLabel.toLocaleLowerCase('pt-BR'), FEMININE_TYPES.has(type.id))
}

/**
 * Where the territory's share of the biome lies, for the tile "do bioma
 * Caatinga fica na Paraíba": a state by name, "na Paraíba", "em Pernambuco";
 * any other unit as "nesta terra indígena", "neste assentamento".
 */
export function territoryLocative(territory: TerritoryPayload, type: TerritoryType): string {
  const uf = type.id === 'estado' ? stateUf(territory) : undefined
  const state = uf ? STATE_LOCATIVE[uf] : undefined
  return state ?? TERRITORY_SCRIPT.inThisUnit(type.unitLabel.toLocaleLowerCase('pt-BR'), FEMININE_TYPES.has(type.id))
}

/** "da Paraíba", "de Sergipe e da Bahia"; null for a context the table does not know. */
function ofStates(context: string | undefined): string | null {
  if (!context) return null
  const parts: string[] = []
  for (const uf of context.split('/').map((s) => s.trim())) {
    const name = STATE_NAMES[uf]
    if (!name) return null
    parts.push(withArticle(name, STATE_ARTICLE[uf]).of)
  }
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
}

/** "Terra Indígena" as a sentence starts it: "Terra indígena". */
function sentenceCase(label: string): string {
  return label.charAt(0) + label.slice(1).toLocaleLowerCase('pt-BR')
}

/**
 * The band's subtitle (spec, "Band, tabs, navigation"): "Recorte paraibano
 * dentro da Caatinga" for a state; "Município da Paraíba, inteiro dentro da
 * Caatinga", or "…, 60% dentro da Caatinga", for the other types; the unit and
 * its state alone when the recorte's file has no share.
 */
export function bandSubtitle(territory: TerritoryPayload, type: TerritoryType): string {
  const band = TERRITORY_SCRIPT.band
  if (isBioma(type)) return band.biome
  if (type.id === 'estado') {
    const uf = stateUf(territory)
    const demonym = uf ? STATE_DEMONYM[uf] : undefined
    return demonym ? band.state(demonym) : band.anyState
  }
  const states = ofStates(territory.context)
  const unit = states ? `${sentenceCase(type.unitLabel)} ${states}` : sentenceCase(type.unitLabel)
  const share = territory.caatingaSharePct
  if (share === null) return unit
  const inside = wholeInside(share) ? band.whole(FEMININE_TYPES.has(type.id)) : formatPercent(share)
  return `${unit}, ${band.inside(inside)}`
}
