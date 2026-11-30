// The strings of the Territórios story.
//
// Editors keep the story's words in Contentful (lib/content/territorios.ts);
// storyScript(), at the end of this file, turns that copy into the templates
// lib/territorios/storyText.ts fills, with the years of each series from
// config/territorios/story.ts. What stays here is what the copy leaves in
// code: interface labels, the chart descriptions read by screen readers and
// the grammar tables.
//
// Templates receive values already formatted by lib/territorios/storyValues.ts;
// lib/territorios/storyText.ts picks the variant.
//
// A step is titled by its tab's name over a question of at most fifteen
// words, shows a big figure and an answer of at most forty, and compares the
// territory with the whole Caatinga. It closes with the "Caatinga Interativa"
// box, whose button opens the tab's term in the Glossário, and the source of
// its data.

import { fillPlaceholders as fill } from '@/lib/content/site/model'
import { territoriosCopyDefaults, type TerritoriosCopy } from '@/lib/content/territorios'
import { numero } from '@/lib/mapa/format'
import { displayName } from '@/lib/territorios/featureIds'
import type { TerritoryNames } from '@/lib/territorios/territoryNames'
import { FIRE_FIRST_YEAR, FIRE_LAST_YEAR, RAIN_LAST_YEAR } from '@/config/territorios/story'
import type { RainYearKind, Reading, StepId, TerritoryTypeId } from '@/types/territorios'

export const UI = {
  loading:       'Carregando os dados',
  unavailable:    'Não foi possível carregar estes dados.',
  territoryUnavailable: 'Não foi possível carregar os dados deste território.',
  retry:          'Tentar novamente',
  rateLimited:    'Muitos acessos no momento. Aguarde e tente novamente.',
  sessionExpired: 'Sua sessão expirou.',
  signIn:         'Entrar novamente',

  stepsLabel:       'Etapas do recorte',
  /** Over the territory's name in the report's band (Figma 19591:12020). */
  eyebrow:          'Território',
  /** Read before the tab named by each button between tabs; the design shows only the name. */
  previousTab:      'Anterior: ',
  nextTab:          'Próxima: ',
  changeTerritory:  'Trocar território',
  sourceLabel:      'Fonte dos dados:',
  /** Over the box that closes each tab (Figma 19591:12088), uppercase on screen. */
  interactive:      'Caatinga Interativa',
  /** Read after the box's button, which opens the Glossário in a new tab. */
  interactiveNewTab: '(abre a Caatinga Interativa em nova aba)',

  share:            'Compartilhar',
  linkCopied:       'Link copiado',
  copyFailed:       'Não foi possível copiar o link.',

  mapUnavailable: 'Mapa indisponível',
  /** The map's column beside the report (spec, "Map panel"). */
  mapPanel:          'Mapa do território',
  /**
   * The fullscreen button's name, the same in both states, since aria-pressed
   * says which one it is; the handoff's (19591:17345) second label is its
   * tooltip in fullscreen.
   */
  mapFullscreen:     'Mapa em tela cheia',
  mapFullscreenExit: 'Sair da tela cheia',
  mapBack:           'Voltar',

  /**
   * The land use year comparator on the map (Figma 19591:17345, "Comparador
   * de anos"): the divider's name and value, each pill's select and the share
   * beside it ("57% vegetação nativa").
   */
  comparatorDivider: 'Divisor entre os anos',
  comparatorValue:   (left: number, right: number, position: number) =>
    `${left} à esquerda e ${right} à direita; divisor em ${position}%`,
  comparatorLeft:    'Ano à esquerda',
  comparatorRight:   'Ano à direita',
  comparatorShare:   (share: string) => `${share} vegetação nativa`,
} as const

/**
 * "Baixar" and its A4 sheets (Figma 19591:11849, "Baixar (menu suspenso)";
 * the A4 frames 19591:15361–16024 and their notes, 19591:17198).
 */
export const SHEET_SCRIPT = {
  menu:        'O que baixar',
  thisTab:     'Só esta aba',
  /** "Chuva · 1 página". */
  thisTabNote: (tab: string) => `${tab} · 1 página`,
  allTabs:     'Todas as abas',
  allTabsNote: (count: number) => `${count} páginas A4 em um único arquivo`,
  dialog:      'Painel em PDF',
  print:       'Baixar PDF',
  /** Spoken once "Baixar PDF" can be pressed, every sheet settled. */
  ready:       'Folhas prontas para baixar em PDF.',
  close:       'Fechar',
  /** The sheet's header, uppercase on paper. */
  brand:       'Caativar',
  /** "Painel do recorte territorial · 29/11/2026", the day the sheet was made. */
  dated:       (date: string) => `Painel do recorte territorial · ${date}`,
  north:       'N',
  /** "100 km", "0,5 km". */
  scale:       (km: number) => `${km.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} km`,
  /**
   * The map's one swatch, on the sheet's outline and on the Território tab's
   * map (analysedAreaLabel): the area every figure measured, inside the biome
   * when the territory was clipped to it (Figma 19591:15361, 19591:12020),
   * the whole of it for the biome and a municipality crossing its edge.
   */
  insideBiome: 'Dentro da Caatinga (analisada)',
  analysed:    'Área analisada',
  /** A land use map's year and its native vegetation (Figma 19591:15586): "69% vegetação". */
  yearShare:   (share: string) => `${share} vegetação`,
  /**
   * The note under the source: the sheet draws the territory's real outline
   * alone (spec, "Calls made by the plan" 6), and the tab's map with its data
   * is on the screen the link opens.
   */
  mapNote:      'Contorno real.',
  themeMapNote: 'Contorno real. O mapa com os dados fica no endereço abaixo.',
} as const

const TWO_FINGERS = 'Use dois dedos para mover o mapa'

/** MapLibre's control strings. */
export const MAP_LOCALE = {
  'Map.Title':                            'Mapa',
  'NavigationControl.ZoomIn':             'Aproximar',
  'NavigationControl.ZoomOut':            'Afastar',
  'AttributionControl.ToggleAttribution': 'Alternar atribuição',
  // StoryMap turns wheel zoom off, so a one-finger pan is the only gesture the
  // map blocks; the desktop message shows for it on a touch screen with a
  // mouse, and "Ctrl + scroll" would name a gesture that does nothing.
  'CooperativeGesturesHandler.WindowsHelpText': TWO_FINGERS,
  'CooperativeGesturesHandler.MacHelpText':     TWO_FINGERS,
  'CooperativeGesturesHandler.MobileHelpText':  TWO_FINGERS,
}

export const TERRITORY_SCRIPT = {
  /** `context` is the state; left out for a state, whose name already is one. */
  title: (name: string, context?: string) => (context ? `${displayName(name)} (${context})` : displayName(name)),
  /** The territory's share of the biome, in a tile under the cards: "do bioma Caatinga fica na Paraíba" (Figma 19591:12020). */
  biomeShare: (where: string) => `do bioma Caatinga fica ${where}`,
  /** Where a unit other than a state holds that share: "nesta terra indígena", "neste assentamento". */
  inThisUnit: (unit: string, feminine: boolean) => `${feminine ? 'nesta' : 'neste'} ${unit}`,
  /** Its place by area among the territories of its type (19591:12020, 19591:12927). */
  rankValue: (position: number, feminine: boolean) => `${numero(position, 0)}${feminine ? 'ª' : 'º'}`,
  rankText:  (total: number, plural: string, feminine: boolean) =>
    `maior entre ${feminine ? 'as' : 'os'} ${numero(total, 0)} ${plural}`,
  /** A state's place: every state of the file has area in the biome, as it is clipped to it. */
  stateRankText: (total: number) => `maior entre os ${numero(total, 0)} estados com área na Caatinga`,
  /** The Território tab's two cards (Figma 19591:12020, 19591:12927); labels uppercase on screen. */
  cards: {
    insideLabel: 'Dentro da Caatinga',
    /** "da Paraíba está na Caatinga". */
    inside:      (of: string) => `${of} está na Caatinga`,
    areaLabel:   'Área analisada',
    /** A clipped territory with part of it outside the biome. */
    areaPartial: (of: string) => `É a parte ${of} que está dentro da Caatinga. Só ela entra na análise das próximas abas.`,
    /** "É o município inteiro.", "É a terra indígena inteira." */
    areaWhole:   (unit: string, feminine: boolean) =>
      `É ${feminine ? 'a' : 'o'} ${unit} ${feminine ? 'inteira' : 'inteiro'}. Tudo entra na análise das próximas abas.`,
    /** Where a partial territory's communities were counted, as the frame words it. */
    analysedArea: 'na área analisada',
  },
  /**
   * The legend of the share bar under the cards. "analisada" marks the part
   * the next tabs measure; a municipality is measured whole, so where part of
   * it lies outside, neither part is marked.
   */
  share: {
    inside:      'Dentro da Caatinga',
    outside:     'Fora da Caatinga',
    analysed:    (part: string) => `${part} · analisada`,
    notAnalysed: (part: string) => `${part} · não analisada`,
  },
  /** The counters of communities inside the territory: label (uppercase on screen), one, many. */
  communities: {
    indigenous: { label: 'Indígenas',     one: 'terra indígena',        many: 'terras indígenas' },
    quilombola: { label: 'Quilombolas',   one: 'território quilombola', many: 'territórios quilombolas' },
    settlement: { label: 'Assentamentos', one: 'assentamento',          many: 'assentamentos' },
  },
  /** The bioma's own names, in place of its feature's "Bioma Caatinga". */
  biome: { name: 'Caatinga', the: 'a Caatinga', of: 'da Caatinga' },
  /** Where a figure was measured: the part of the territory inside the biome, or all of it ("no município"). */
  scope: {
    partial: 'na parte analisada',
    whole:   (unit: string, feminine: boolean) => `${feminine ? 'na' : 'no'} ${unit}`,
    /** The same after "de", as in "média da parte analisada", "média do município". */
    partialOf: 'da parte analisada',
    wholeOf:   (unit: string, feminine: boolean) => `${feminine ? 'da' : 'do'} ${unit}`,
  },
  /** Under the territory's name in the report's band (spec, "Band, tabs, navigation"). */
  band: {
    state:  (demonym: string) => `Recorte ${demonym} dentro da Caatinga`,
    /** For a state the table does not know. */
    anyState: 'Recorte dentro da Caatinga',
    /** "inteiro dentro da Caatinga", "60% dentro da Caatinga". */
    inside: (share: string) => `${share} dentro da Caatinga`,
    whole:  (feminine: boolean) => (feminine ? 'inteira' : 'inteiro'),
    biome:  'A Caatinga inteira, em nove estados.',
  },
}

/** Types whose unit is feminine in Portuguese: "a 3ª maior terra indígena". */
export const FEMININE_TYPES: ReadonlySet<TerritoryTypeId> = new Set<TerritoryTypeId>(['terra_indigena'])

/**
 * States the Caatinga spans, as "na Paraíba" takes them. A context the table
 * does not know leaves the state out of the sentence.
 */
export const STATE_LOCATIVE: Record<string, string> = {
  AL: 'em Alagoas',
  BA: 'na Bahia',
  CE: 'no Ceará',
  MG: 'em Minas Gerais',
  PB: 'na Paraíba',
  PE: 'em Pernambuco',
  PI: 'no Piauí',
  RN: 'no Rio Grande do Norte',
  SE: 'em Sergipe',
}

/**
 * The states as their names take an article, keyed by UF: "a Paraíba", "o
 * Ceará", "Pernambuco". A state's own payload names it by `featureName`,
 * which STATE_NAMES turns back into its UF.
 */
export const STATE_NAMES: Record<string, string> = {
  AL: 'Alagoas',
  BA: 'Bahia',
  CE: 'Ceará',
  MA: 'Maranhão',
  MG: 'Minas Gerais',
  PB: 'Paraíba',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RN: 'Rio Grande do Norte',
  SE: 'Sergipe',
}

export const STATE_ARTICLE: Record<string, 'a' | 'o' | null> = {
  AL: null,
  BA: 'a',
  CE: 'o',
  MA: 'o',
  MG: null,
  PB: 'a',
  PE: null,
  PI: 'o',
  RN: 'o',
  SE: null,
}

/** "Recorte paraibano dentro da Caatinga". */
export const STATE_DEMONYM: Record<string, string> = {
  AL: 'alagoano',
  BA: 'baiano',
  CE: 'cearense',
  MA: 'maranhense',
  MG: 'mineiro',
  PB: 'paraibano',
  PE: 'pernambucano',
  PI: 'piauiense',
  RN: 'potiguar',
  SE: 'sergipano',
}

/** The rain classes, as the bands over the class bar and the chart's tags name them. */
export const RAIN_KIND_LABELS: Record<RainYearKind, string> = {
  seco:    'Seco',
  normal:  'Normal',
  chuvoso: 'Chuvoso',
}

/** Read after a year-by-year chart's name, on the group of its years. */
const YEAR_KEYS =
  'Use as setas para a esquerda e para a direita para passar de um ano a outro; Home e End vão ao primeiro e ao último ano.'

/** A year without data, in a chart's summary and as a screen reader reads the year. */
const NO_VALUE = 'sem dado'

function joinNonEmpty(...parts: (string | null)[]): string {
  return parts.filter(Boolean).join(' ')
}

/**
 * Labels and accessible descriptions of the charts. A description reads the
 * chart aloud with the figures the drawing labels.
 */
export const CHART_SCRIPT = {
  biome: 'Caatinga',
  /** The question over each chart, as the step's title asks its own. */
  titles: {
    uso:          'Quanto a vegetação nativa mudou?',
    chuvaClass:   'Como esse ano é classificado?',
    chuvaYears:   'Como foi a chuva ano a ano?',
  },
  /**
   * The Estoque tab (Figma 19591:12689, 19591:13583): the total's card, the
   * stock per hectare beside the Caatinga's under its question, and where the
   * carbon is. The total's caption comes from the copy (answers.estoque.unit).
   * `of` and `the` name the territory ("da Paraíba", "a Paraíba").
   */
  estoque: {
    /** The total's label, uppercase on screen: "Estoque total da Paraíba". */
    totalLabel:       (of: string) => `Estoque total ${of}`,
    compareTitle:     (the: string) => `Como ${the} se compara à Caatinga?`,
    compareText:      'Toneladas de carbono por hectare.',
    densityUnit:      't/ha',
    /** Under each figure per hectare, the territory's and the Caatinga's. */
    densityCaption:   'de carbono em cada hectare',
    compositionTitle: 'Onde está o carbono?',
    compositionText:  'Como o estoque se divide entre o solo e as partes da vegetação.',
    /** The composition table's headers. */
    shareHeader:      'Do estoque',
    tonnesHeader:     'Toneladas',
    /** The tick on the map's stock ramp: "Traço: 46 t/ha, média da parte analisada". */
    mapMarker:        (perHa: string, scopeOf: string) => `Traço: ${perHa} t/ha, média ${scopeOf}`,
  },
  /**
   * The Fluxo tab (Figma 19591:12828, 19591:13723): the balance's card with
   * its class, the tree cover bar and the carbon per hectare beside the
   * Caatinga's. The balance's caption comes from the copy (answers.fluxo).
   */
  fluxo: {
    /** Uppercase on screen. */
    balanceLabel: 'Saldo das áreas com árvores',
    /** The balance's class tag, as the map legend names the two classes. */
    tag:          { removal: 'Tirou carbono do ar', emission: 'Lançou carbono no ar' },
    /** Over each bar, as the class tag names the two ways. */
    parcel:       { removal: 'Tirou do ar', emission: 'Lançou no ar' },
    /** After a figure, "de" after millions and billions: "740 mil t de CO₂e", "88,1 milhões de t de CO₂e". */
    parcelUnit:   (figure: string) => (/(lhão|lhões)$/.test(figure) ? 'de t de CO₂e' : 't de CO₂e'),
    /** The chart as a screen reader reads it: "Tirou do ar: 740 mil toneladas de CO₂e. Lançou no ar: 280 mil toneladas de CO₂e." */
    parcelsDescription: (removals: string, emissions: string) => {
      const tonnes = (figure: string) => `${figure} ${/(lhão|lhões)$/.test(figure) ? 'de ' : ''}toneladas de CO₂e`
      return `Tirou do ar: ${tonnes(removals)}. Lançou no ar: ${tonnes(emissions)}.`
    },
    /**
     * Under the bars, what the data leave out: Harris et al. (2021) count only
     * the taller, closed vegetation, here the share of the area it covers
     * ("13% de Campina Grande").
     */
    extent: (share: string | null, of: string) =>
      `O dado conta só as áreas com árvores de mais de 5 m e copas cobrindo mais de 30% do chão${share === null ? '' : `, ${share} ${of}`}. `
      + 'A vegetação mais baixa ou mais aberta da Caatinga fica fora deste saldo.',
    /** Closes the balance's caption: the balance per hectare with trees, by which way it went, and the Caatinga's where it went the same way. */
    perHa: {
      removal:  (here: string) => `Em cada hectare com árvores, o saldo foi de ${here} t de CO₂e tiradas do ar.`,
      emission: (here: string) => `Em cada hectare com árvores, o saldo foi de ${here} t de CO₂e lançadas no ar.`,
      biome:    (biome: string) => `Na Caatinga, foi de ${biome} t de CO₂e.`,
    },
  },
  /**
   * The Uso da terra tab (Figma 19591:12316, 19591:13217): its cards and the
   * year-by-year chart. `of` names the territory after "de" ("da Paraíba").
   */
  uso: {
    /** A card's label, uppercase on screen: "Paraíba em 2025". */
    cardLabel:    (name: string, year: number) => `${name} em ${year}`,
    /** "da Paraíba com vegetação nativa". */
    cardCaption:  (of: string) => `${of} com vegetação nativa`,
    biomeCaption: 'do bioma com vegetação nativa',
    /** Under "Quanto a vegetação nativa mudou?". */
    yearsText:    (of: string, first: number, last: number) => `Parte ${of} com vegetação nativa em cada ano, de ${first} a ${last}.`,
    /** A year as a screen reader reads it: "2025: Paraíba 57%, Caatinga 63%". */
    year:         (year: number, values: string[]) => `${year}: ${values.join(', ')}`,
    value:        (name: string, value: string) => `${name} ${value}`,
    noValue:      NO_VALUE,
    /** Beside the summary while its year is the one the map draws, uppercase on screen. */
    onMap:        'No mapa',
    instruction:  YEAR_KEYS,
    /** The legend under the chart, the name in bold: "Paraíba: de 69% para 57%". */
    legendName:   (name: string) => `${name}:`,
    legendChange: (from: string, to: string) => `de ${from} para ${to}`,
  },
  /**
   * The Fogo tab (Figma 19591:12454, 19591:13358): the Caatinga's card, the
   * yearly chart and the recurrence bars and table. The territory's card
   * takes its caption from the copy (answers.fogo.unit). `of` and `the` name
   * the territory ("da Paraíba", "a Paraíba"), as the charts' titles do.
   */
  fogo: {
    /** Under the Caatinga's figure, beside the territory's. */
    biomeCaption: 'da área queimou ao menos uma vez no mesmo período',
    yearsTitle:   (of: string) => `Quanto ${of} queimou ao longo do tempo?`,
    yearsText:    `Cada barra é um ano, de ${FIRE_FIRST_YEAR} a ${FIRE_LAST_YEAR}. É a parte da área que queimou naquele ano.`,
    /** A bar as a screen reader reads it: "2003: 1,3%". */
    bar:          (year: number, share: string) => `${year}: ${share}`,
    /**
     * After the selected year's share: "da área queimou, acima da média anual
     * da Caatinga"; "igual à" only where the year and the mean print the same
     * (printedReading), and nothing to compare with without the mean.
     */
    summary:      (reading: Reading | null) => (reading === null
      ? 'da área queimou'
      : `da área queimou, ${{ acima: 'acima da', abaixo: 'abaixo da', perto: 'igual à' }[reading]} média anual da Caatinga`),
    /** The summary of a year off the chart. */
    noValue:      NO_VALUE,
    /** Beside the default year's summary, uppercase on screen. */
    peak:         'Ano com mais fogo',
    instruction:  YEAR_KEYS,
    /** The legend under the chart: the bars, then the mean's line, its label in bold. */
    yearLegend:   'Área queimada no ano',
    meanLegend:   'Média anual da Caatinga:',
    levelsTitle:  (the: string) => `Quantas vezes o fogo atingiu ${the}?`,
    levelsText:   `Parte da área por número de anos com fogo, de ${FIRE_FIRST_YEAR} a ${FIRE_LAST_YEAR}.`,
    levels: {
      never:     'Nunca queimou',
      once:      '1 vez',
      twoToFour: '2 a 4 vezes',
      fivePlus:  '5 vezes ou mais',
    },
  },
  /**
   * The Chuva tab (Figma 19591:12116, 19591:13013): its cards, the bands the
   * year is classed on and the year-by-year chart. `of` names the territory
   * after "de" ("da Paraíba"); `inBiome` says all of it was measured inside
   * the Caatinga (measuredInsideBiome), so a crossing municipality and the
   * bioma are never placed "dentro da Caatinga".
   */
  chuva: {
    /** The year's card, its label uppercase on screen: "Paraíba em 2025". */
    yearLabel:   (name: string, year: number) => `${name} em ${year}`,
    yearTag:     { seco: 'Ano seco', normal: 'Ano normal', chuvoso: 'Ano chuvoso' } satisfies Record<RainYearKind, string>,
    /** "de chuva em 2025, 23% abaixo da média histórica da Paraíba". */
    yearCaption: (year: number, fromMean: string) => `de chuva em ${year}, ${fromMean}`,
    /** A year against the territory's mean; "igual à" only on the mean itself. */
    fromMean:    (pct: string, direction: 'above' | 'below' | 'near', of: string) =>
      direction === 'near'
        ? `igual à média histórica ${of}`
        : `${pct} ${direction === 'above' ? 'acima' : 'abaixo'} da média histórica ${of}`,
    meanLabel:   'Média histórica',
    meanCaption: (of: string, inBiome: boolean, first: number, last: number) =>
      `chuva média por ano ${of}${inBiome ? ' dentro da Caatinga' : ''}, de ${first} a ${last}`,
    biomeLabel:  'Média histórica da Caatinga',
    biomeCaption: {
      perto:  'a média daqui é próxima à do bioma',
      acima:  'a média daqui é maior que a do bioma',
      abaixo: 'a média daqui é menor que a do bioma',
    } satisfies Record<Reading, string>,
    rankLabel:   (year: number) => `Posição de ${year}`,
    rankCaption: (end: 'seco' | 'chuvoso', total: number) => `mais ${end} entre os ${numero(total, 0)} anos medidos`,

    /** Under "Como esse ano é classificado?": how many years each class takes. */
    classText: (of: string, seco: number, normal: number, chuvoso: number) => {
      const dry = seco === 1 ? 'o mais seco é classificado como seco' : `os ${seco} mais secos são classificados como secos`
      const middle = normal === 1 ? 'o do meio como normal' : `os ${normal} do meio como normais`
      const wet = chuvoso === 1 ? 'o mais chuvoso como chuvoso' : `os ${chuvoso} mais chuvosos como chuvosos`
      return `Cada ano é comparado com os outros anos ${of}: ${dry}, ${middle} e ${wet}.`
    },
    /** The bands of the year's class, by the terciles of the territory's own years. */
    bands: {
      seco:    (low: string) => `abaixo de ${low} mm`,
      normal:  (low: string, high: string) => `${low} a ${high} mm`,
      chuvoso: (high: string) => `acima de ${high} mm`,
    },
    /** Under the bands, at the year's place: "Paraíba: 606 mm". */
    marker: (name: string, mm: string) => `${name}: ${mm} mm`,
    /** The bands as a screen reader reads them, with the year when it has data. */
    classDescription: (year: { year: number; kind: string; mm: string } | null, low: string, high: string) => joinNonEmpty(
      year && `${year.year}: ${year.kind}, ${year.mm} mm.`,
      `Pelos terços dos anos daqui, seco abaixo de ${low} mm, normal de ${low} a ${high} mm, chuvoso acima de ${high} mm.`,
    ),

    /** Under "Como foi a chuva ano a ano?". */
    yearsText: (first: number, last: number) => `Cada barra é um ano, de ${first} a ${last}.`,
    /** A bar as a screen reader reads it: "1985: 1.618 mm, chuvoso". */
    bar:       (year: number, mm: string, kind: string) => `${year}: ${mm} mm, ${kind}`,
    noBar:     (year: number) => `${year}: sem dado`,
    /** The summary of a year without data. */
    noValue:   NO_VALUE,
    /** Beside the default year's summary, uppercase on screen. */
    peak:      'Ano mais chuvoso',
    /** Read after the chart's name, on the group of its bars. */
    instruction: YEAR_KEYS,
    /** The legend under the chart: the mean's line, then each class, the label in bold. */
    meanLegend: (of: string, inBiome: boolean) => `Média histórica ${of}${inBiome ? ' na Caatinga' : ''}:`,
    kindCount:  (n: number) => (n === 1 ? '1 ano' : `${numero(n, 0)} anos`),
    kindVerb:   (kind: RainYearKind, n: number) => {
      const name = { seco: 'seco', normal: 'normal', chuvoso: 'chuvoso' }[kind]
      return n === 1 ? `foi ${name}` : `foram ${kind === 'normal' ? 'normais' : `${name}s`}`
    },

    /** The tick on the map's rain ramp (Figma 19591:12116): "Traço: 606 mm, média de 2025 na parte analisada". */
    mapMarker: (mm: string, year: number, scope: string) => `Traço: ${mm} mm, média de ${year} ${scope}`,
  },
}

/** A text around its one term: `{termo}` marks where the word goes. */
export interface LinkedText {
  before: string
  /** Null when the text names no `{termo}`: it then reads without it. */
  term:   string | null
  after:  string
}

/**
 * The "Caatinga Interativa" box that closes a tab: why the theme matters, the
 * glossary term its button opens, and the source of the tab's data, shown
 * under the box. `text` may still name `{doTerritorio}`; drawerText() fills it.
 */
export interface GlossaryDrawer {
  title:     string
  text:      LinkedText
  termTitle: string
  termText:  string
  button:    string
  source:    string
}

function linkedText(template: string, term: string): LinkedText {
  const at = template.indexOf('{termo}')
  if (at < 0) return { before: template, term: null, after: '' }
  return { before: template.slice(0, at), term, after: template.slice(at + '{termo}'.length) }
}

/**
 * The story's words, built from the copy editors keep in Contentful. The
 * server reads the copy and sends plain strings, since functions do not cross
 * into a client component; the client builds this once
 * (components/territorios/StoryScriptContext.tsx).
 */
export function storyScript(copy: TerritoriosCopy) {
  const { apresentacao, territorio, estoque, fluxo, uso, fogo, chuva } = copy
  const drawerOf = (tab: TerritoriosCopy[StepId]): GlossaryDrawer => ({
    title:     tab.porqueTitulo,
    text:      linkedText(tab.porqueTexto, tab.porqueTermo),
    termTitle: tab.termoTitulo,
    termText:  tab.termoTexto,
    button:    tab.termoBotao,
    source:    tab.fonte,
  })
  const drawer: Record<StepId, GlossaryDrawer> = {
    territorio: drawerOf(territorio),
    chuva:      drawerOf(chuva),
    uso:        drawerOf(uso),
    fogo:       drawerOf(fogo),
    estoque:    drawerOf(estoque),
    fluxo:      drawerOf(fluxo),
  }
  return {
    intro: {
      title:     apresentacao.titulo,
      lead:      apresentacao.chamada,
      chooseCut: apresentacao.recortesTitulo,
    },
    /**
     * The question under a tab's name, shown as soon as the tab opens, before
     * its data arrives; it may name the territory, as `{territorio}` ("a
     * Paraíba") or `{doTerritorio}` ("da Paraíba").
     */
    question: (step: StepId, names: TerritoryNames): string => {
      const questions: Record<StepId, string> = {
        territorio: territorio.pergunta,
        estoque:    estoque.pergunta,
        fluxo:      fluxo.pergunta,
        uso:        uso.pergunta,
        fogo:       fogo.pergunta,
        chuva:      fill(chuva.pergunta, { anoFinal: RAIN_LAST_YEAR }),
      }
      return fill(questions[step], { territorio: names.the, doTerritorio: names.of })
    },
    territory: {
      biomeShare:    TERRITORY_SCRIPT.biomeShare,
      rankText:      TERRITORY_SCRIPT.rankText,
      stateRankText: TERRITORY_SCRIPT.stateRankText,
    },
    /** The sentence under each theme's big figure; storyText.ts picks the variant. */
    answers: {
      estoque: {
        /** Under the total: "de toneladas de carbono". */
        unit:   (tonnes: string) => fill(estoque.unidade, { toneladas: tonnes }),
        noData: estoque.respostaSemDado,
      },
      // The tab's figures are its cards (CHART_SCRIPT.fluxo); the answer
      // only says when no trees were mapped.
      fluxo: {
        /** Under the balance, before the answer: "de t de CO₂e". */
        unit:      (tonnes: string) => fill(fluxo.unidade, { toneladas: tonnes }),
        removal:   fluxo.respostaRemocao,
        emission:  fluxo.respostaEmissao,
        balance:   fluxo.respostaEquilibrio,
        noForest:  fluxo.respostaSemArvores,
      },
      // The tab's figures are its cards (CHART_SCRIPT.uso); the answer only
      // says when there is nothing to show.
      uso: {
        noData: uso.respostaSemDado,
      },
      // The tab's figures are its cards (CHART_SCRIPT.fogo); the answer only
      // says when there is nothing to show.
      fogo: {
        /** Under the territory's figure: "da área queimou ao menos uma vez entre 1985 e 2023". */
        unit:    fill(fogo.unidade, { anoInicial: FIRE_FIRST_YEAR, anoFinal: FIRE_LAST_YEAR }),
        none:    fill(fogo.respostaNenhum, { anoInicial: FIRE_FIRST_YEAR, anoFinal: FIRE_LAST_YEAR }),
        noData:  fogo.respostaSemDado,
      },
      // The tab's figures are its cards (CHART_SCRIPT.chuva); the answer
      // only says what is missing.
      chuva: {
        missing:  fill(chuva.respostaSemAno, { anoFinal: RAIN_LAST_YEAR }),
        noData:   chuva.respostaSemDado,
      },
    },
    /** The "Caatinga Interativa" box that closes each tab, the território one included. */
    drawer,
    /**
     * The box's text as it reads: its term plain, since the button carries the
     * link, and the territory named where it says `{doTerritorio}` ("da Paraíba").
     */
    drawerText: (step: StepId, names: TerritoryNames): string => {
      const { before, term, after } = drawer[step].text
      const named = (part: string) => fill(part, { doTerritorio: names.of })
      return `${named(before)}${term ?? ''}${named(after)}`
    },
  }
}

export type StoryScript = ReturnType<typeof storyScript>

/** The story as the code ships it: what the page shows without Contentful. */
export const SHIPPED_STORY_SCRIPT: StoryScript = storyScript(territoriosCopyDefaults())
