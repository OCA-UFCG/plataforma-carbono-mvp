import { copyDefaults, defineCopy, line, paragraph, type Copy, type CopyType } from './site/model'

// Copy of the Territórios story (/territorios, the "Recorte Territorial"). Each
// tab has a content type, so an editor finds a tab's words in one entry: its
// question, the "Caatinga Interativa" box that closes it (why the theme
// matters, then the glossary term its button opens) and the source of its
// data, under the box. The presentation over the gallery of types has a type
// of its own.
//
// LEGACY: each theme's `resumoTitulo`, the title of its card on the summary, is
// unread since the summary repeated the steps under their questions; the
// "Sobre os dados" fields (each tab's `sobre*` and the whole
// `territoriosSobreDados` type) are unread since the summary, which closed with
// them, was taken out; the Território tab's four "Resposta · …" fields are
// unread since the tab shows its cards instead (Figma 19591:12020), and so are
// the Chuva tab's two "Número · …" fields and five of its "Resposta · …"
// ones (all but "Sem dado do ano" and "Sem dado"), whose figures its cards
// now give (Figma 19591:12116), and the Uso da terra tab's "Número ·
// Unidade" and every "Resposta · …" field but "Sem dado", for the same reason
// (Figma 19591:12316), and the Fogo tab's "Resposta · Comparação", whose
// figure the Caatinga's card now gives (Figma 19591:12454); its "Número ·
// Unidade" stays read, under the territory's card. The Fluxo tab's two
// "Resposta · Parte da área" fields are unread too, since its tree cover bar
// gives the share (Figma 19591:12828). They stay declared because
// `npm run contentful:provision -- --apply` puts the whole content type, and
// Contentful refuses to drop a field that was not omitted first (see
// GLOSSARIO_PAGINA in lib/content/paginas.ts).
//
// Each tab's answer, the sentence under its big figure, is a set of fields
// named "Resposta · ...": the page picks one by the data (a dry or rainy year,
// a loss or a gain of native vegetation) and fills its placeholders.
//
// What stays in config/territorios/: interface labels (tabs, buttons, loading
// and error messages), the chart descriptions read by screen readers and the
// grammar tables ("na Paraíba", "3ª"). The years of
// each series are placeholders, filled from config/territorios/story.ts by
// storyScript(), so that a data update does not leave the copy behind.

const ONE_ENTRY = 'Há uma única entrada deste tipo: edite-a, não crie outra.'

const ANO_INICIAL = { anoInicial: 'primeiro ano dos dados' }
const ANO_FINAL = { anoFinal: 'último ano dos dados' }
const ANOS = { ...ANO_INICIAL, ...ANO_FINAL }
const TIPO = { nome: 'nome do território', tipo: 'tipo com artigo, como "um município" ou "uma terra indígena"' }
const MEDIA = { media: 'média anual do território, em mm' }
const VARIACAO_CAATINGA = { variacaoCaatinga: 'variação da Caatinga em pontos percentuais' }
const TERMO = { termo: 'o campo "Por que importa · Palavra"' }
// The territory as a question or a text names it; config/territorios/storyScript.ts fills them.
const TERRITORIO = { territorio: 'nome do território com artigo, como "a Paraíba"' }
const DO_TERRITORIO = { doTerritorio: 'nome do território com "de", como "da Paraíba"' }

// A tab type's description: `reads` lists what the page shows of it before
// the box and the source every tab closes with, and `unread` names its LEGACY
// fields (see the note at the top).
function tabDescription(tab: string, reads: string, unread: string): string {
  return `Aba "${tab}" do Recorte Territorial (/territorios): ${reads}, a caixa "Caatinga Interativa" ("Por que importa · …" e "Interativa · …") e a fonte dos dados, abaixo dela. Os campos ${unread} não aparecem mais na página. ${ONE_ENTRY}`
}

// The LEGACY fields every theme tab keeps from the summary.
const SUMMARY_FIELDS = '"Resumo · Título do cartão" e "Sobre os dados · …"'

// The glossary term of a tab's "Caatinga Interativa" box: its name, a line on
// it and the button that opens it in the Glossário.
function glossaryTerm(title: string, text: string, button: string) {
  return {
    termoTitulo: line('Interativa · Termo', title),
    termoTexto:  line('Interativa · Texto do termo', text),
    termoBotao:  line('Interativa · Botão', button),
  }
}

export const TERRITORIOS_APRESENTACAO = defineCopy({
  id: 'territoriosApresentacao',
  name: 'Territórios · Apresentação',
  description: `Abertura do Recorte Territorial (/territorios): o título, que fica também na escolha do território, o texto abaixo dele e o título da galeria de recortes. ${ONE_ENTRY}`,
  fields: {
    titulo: line('Título', 'Que território você quer conhecer?'),
    chamada: line(
      'Texto abaixo do título',
      'Conheça o território do seu interesse em um panorama rápido e acessível sobre estoque e fluxo de carbono, uso da terra, ocorrência de fogo e chuva.',
    ),
    recortesTitulo: line('Título da galeria de recortes', 'Escolha o recorte'),
  },
})

export const TERRITORIOS_TERRITORIO = defineCopy({
  id: 'territoriosTerritorio',
  name: 'Territórios · Território',
  description: tabDescription(
    'Território',
    'a pergunta (os cartões abaixo dela vêm dos dados, sem texto deste tipo)',
    '"Resposta · …" e "Sobre os dados · …"',
  ),
  fields: {
    pergunta: line('Pergunta', 'Onde fica e qual é o tamanho?'),
    // LEGACY, see the note at the top: the four "Resposta · …" fields.
    respostaLocalizado: line('Resposta · Com o estado', '{nome} é {tipo} {localizado} {estado}.', {
      ...TIPO,
      localizado: '"localizado" ou "localizada", conforme o tipo',
      estado: 'estado com a preposição, como "na Paraíba"',
    }),
    respostaSemEstado: line('Resposta · Sem o estado', '{nome} é {tipo}.', TIPO),
    respostaEstado: line('Resposta · Estado', 'Área dentro da Caatinga, {parteBioma} do bioma.', {
      parteBioma: 'parte do bioma dentro do estado',
    }),
    respostaBioma: line('Resposta · Bioma', 'A Caatinga inteira, em nove estados.'),
    porqueTitulo: line('Por que importa · Título', 'Por que o recorte importa?'),
    porqueTexto: paragraph(
      'Por que importa · Texto',
      'Os dados de carbono desta plataforma são calculados para o {termo}. Saber quanto {doTerritorio} está dentro dele mostra a que parte do mapa as próximas abas se referem.',
      { ...TERMO, ...DO_TERRITORIO },
    ),
    porqueTermo: line('Por que importa · Palavra', 'bioma Caatinga'),
    ...glossaryTerm('Bioma Caatinga', 'Veja o que define o bioma e onde ele está.', 'Entender o bioma Caatinga'),
    // The frames leave this source "a definir"; the plan's call 4.
    fonte: line('Fonte dos dados', 'IBGE (limites territoriais e limite do bioma)'),
    // LEGACY, see the note at the top: the three "Sobre os dados" fields.
    sobreTitulo: line('Sobre os dados · Título', 'Território'),
    sobreTexto: paragraph('Sobre os dados · Texto', 'Área dentro do limite da Caatinga, segundo o IBGE (2019).'),
    sobreTextoMunicipios: paragraph(
      'Sobre os dados · Texto dos municípios',
      'Município inteiro, segundo o IBGE (2022), inclusive fora da Caatinga.',
    ),
  },
})

export const TERRITORIOS_ESTOQUE = defineCopy({
  id: 'territoriosEstoque',
  name: 'Territórios · Estoque',
  description: tabDescription(
    'Estoque',
    'a pergunta, a legenda do estoque total ("Número · Unidade"), a frase de quando não há dado ("Resposta · Sem dado")',
    SUMMARY_FIELDS,
  ),
  fields: {
    pergunta: line('Pergunta', 'Quanto carbono haveria na vegetação e no solo se a área mantivesse sua cobertura natural?'),
    unidade: line('Número · Unidade', '{toneladas} de carbono', {
      toneladas: '"toneladas", "de toneladas" ou "tonelada", conforme o número',
    }),
    respostaSemDado: line('Resposta · Sem dado', 'Sem dado de carbono para esta área.'),
    porqueTitulo: line('Por que importa · Título', 'Por que o estoque de carbono importa?'),
    porqueTexto: paragraph('Por que importa · Texto', 'O carbono está presente nos troncos, galhos, folhas e raízes das plantas, além da matéria orgânica do solo. Esses {termo} podem ser afetados pelas mudanças no uso da terra.', TERMO),
    porqueTermo: line('Por que importa · Palavra', 'reservatórios'),
    ...glossaryTerm('Estoque de carbono', 'Veja o que é o estoque de carbono e onde ele fica guardado.', 'Entender o estoque de carbono'),
    fonte: line('Fonte dos dados', 'Quarto Inventário Nacional (MCTI, 2020)'),
    // LEGACY, see the note at the top: this field and the "Sobre os dados" ones below it.
    resumoTitulo: line('Resumo · Título do cartão', 'Carbono da vegetação original'),
    sobreTitulo: line('Sobre os dados · Título', 'Estoque'),
    sobreTexto: paragraph(
      'Sobre os dados · Texto',
      'Quarto Inventário Nacional, em quadrados de 100 m. Carbono que a vegetação original guardaria, sem descontar o uso atual da terra; inclui o carbono do solo.',
    ),
    sobreCobertura: line(
      'Sobre os dados · Cobertura parcial',
      'O inventário cobre {percentual} desta área; o total vale só para essa parte.',
      { percentual: 'parte do território com dado do inventário' },
    ),
  },
})

export const TERRITORIOS_FLUXO = defineCopy({
  id: 'territoriosFluxo',
  name: 'Territórios · Fluxo',
  description: tabDescription(
    'Fluxo',
    'a pergunta, a legenda do saldo ("Número · Unidade", seguido de "Resposta · Remoção", "Resposta · Emissão" ou "Resposta · Equilíbrio"), a frase de quando não há árvores ("Resposta · Sem árvores")',
    `"Resposta · Parte da área", "Resposta · Parte da área, sem comparação", ${SUMMARY_FIELDS}`,
  ),
  fields: {
    pergunta: line('Pergunta', 'As áreas com árvores tiraram ou lançaram carbono do ar?'),
    // The balance's card (Figma 19591:12828): the scale word beside the
    // number, then the unit in words and the answer, as its caption.
    unidade: line('Número · Unidade', '{toneladas} de CO₂e', {
      toneladas: '"toneladas", "de toneladas" ou "tonelada", conforme o número',
    }),
    respostaRemocao: line('Resposta · Remoção', 'As áreas com árvores tiraram mais carbono do que lançaram.'),
    respostaEmissao: line('Resposta · Emissão', 'As áreas com árvores lançaram mais carbono do que tiraram.'),
    respostaEquilibrio: line('Resposta · Equilíbrio', 'As áreas com árvores tiraram e lançaram no ar a mesma quantidade de carbono.'),
    // LEGACY, see the note at the top: the two "Resposta · Parte da área" fields.
    respostaParte: line('Resposta · Parte da área', 'Cobrem {percentual} da área, {posicao} dos {percentualCaatinga} da Caatinga.', {
      percentual: 'parte do território com árvores',
      posicao: '"acima", "abaixo" ou "perto"',
      percentualCaatinga: 'parte da Caatinga com árvores',
    }),
    respostaParteSemCaatinga: line('Resposta · Parte da área, sem comparação', 'Cobrem {percentual} da área.', {
      percentual: 'parte do território com árvores',
    }),
    respostaSemArvores: line('Resposta · Sem árvores', 'Não há áreas com árvores mapeadas aqui.'),
    porqueTitulo: line('Por que importa · Título', 'Por que o fluxo de carbono importa?'),
    porqueTexto: paragraph(
      'Por que importa · Texto',
      'A vegetação tira CO₂ do ar ao crescer e o devolve quando é desmatada, queimada ou degradada. Essas trocas são os {termo} {doTerritorio}.',
      { ...TERMO, ...DO_TERRITORIO },
    ),
    porqueTermo: line('Por que importa · Palavra', 'fluxos de carbono'),
    ...glossaryTerm('Fluxos de carbono', 'Entenda como o carbono circula entre a vegetação, o solo e a atmosfera.', 'Entender os fluxos de carbono'),
    fonte: line('Fonte dos dados', 'Global Forest Watch (Harris et al., 2021)'),
    // LEGACY, see the note at the top: this field and the "Sobre os dados" ones below it.
    resumoTitulo: line('Resumo · Título do cartão', 'Carbono trocado com o ar'),
    sobreTitulo: line('Sobre os dados · Título', 'Fluxo'),
    sobreTexto: paragraph(
      'Sobre os dados · Texto',
      'Global Forest Watch, versão 1.4.2, 30 m; saldo de {anoInicial} a {anoFinal}. Áreas com árvores: copas cobrindo mais de 30% do chão em 2000, ou ganho de copas de 2000 a 2020.',
      ANOS,
    ),
  },
})

export const TERRITORIOS_USO = defineCopy({
  id: 'territoriosUso',
  name: 'Territórios · Uso da terra',
  description: tabDescription(
    'Uso da terra',
    'a pergunta, a frase de quando não há dado ("Resposta · Sem dado")',
    `"Número · Unidade", "Resposta · …" (exceto "Sem dado"), ${SUMMARY_FIELDS}`,
  ),
  fields: {
    pergunta: line('Pergunta', 'Como estava a cobertura vegetal nativa?'),
    // LEGACY, see the note at the top: "Número · Unidade" and every
    // "Resposta · …" field but "Sem dado", still read.
    unidade: line('Número · Unidade', 'do território com vegetação nativa'),
    respostaDiminuiu: line(
      'Resposta · Perda',
      'Entre {anoInicial} e {anoFinal}, a área com vegetação nativa no território diminuiu {variacao} pontos percentuais (p.p.).',
      { ...ANOS, variacao: 'variação em pontos percentuais' },
    ),
    respostaAumentou: line(
      'Resposta · Ganho',
      'Entre {anoInicial} e {anoFinal}, a área com vegetação nativa no território aumentou {variacao} pontos percentuais (p.p.).',
      { ...ANOS, variacao: 'variação em pontos percentuais' },
    ),
    respostaEstavel: line(
      'Resposta · Sem variação',
      'Entre {anoInicial} e {anoFinal}, a área com vegetação nativa no território se manteve.',
      ANOS,
    ),
    respostaComparacaoPerda: line(
      'Resposta · Comparação, perda nos dois',
      'Esse valor é {comparacao} à redução que houve na Caatinga, de {variacaoCaatinga} p.p.',
      { comparacao: '"superior", "inferior" ou "próximo"', ...VARIACAO_CAATINGA },
    ),
    respostaComparacaoGanho: line(
      'Resposta · Comparação, ganho nos dois',
      'Esse valor é {comparacao} ao aumento que houve na Caatinga, de {variacaoCaatinga} p.p.',
      { comparacao: '"superior", "inferior" ou "próximo"', ...VARIACAO_CAATINGA },
    ),
    respostaCaatingaPerda: line(
      'Resposta · Perda só na Caatinga',
      'Na Caatinga, houve redução de {variacaoCaatinga} p.p.',
      VARIACAO_CAATINGA,
    ),
    respostaCaatingaGanho: line(
      'Resposta · Ganho só na Caatinga',
      'Na Caatinga, houve aumento de {variacaoCaatinga} p.p.',
      VARIACAO_CAATINGA,
    ),
    respostaSemDado: line('Resposta · Sem dado', 'Sem dado de uso da terra aqui.'),
    porqueTitulo: line('Por que importa · Título', 'Por que o uso da terra importa?'),
    porqueTexto: paragraph('Por que importa · Texto', 'A conversão da vegetação para outros usos, como pastagem, reduz os {termo}.', TERMO),
    porqueTermo: line('Por que importa · Palavra', 'estoques de carbono'),
    ...glossaryTerm('Degradação', 'Entenda como a perda da vegetação nativa reduz o carbono guardado.', 'Entender a degradação'),
    fonte: line('Fonte dos dados', 'MapBiomas, coleção 11'),
    // LEGACY, see the note at the top: this field and the "Sobre os dados" ones below it.
    resumoTitulo: line('Resumo · Título do cartão', 'Vegetação nativa'),
    sobreTitulo: line('Sobre os dados · Título', 'Uso da terra'),
    sobreTexto: paragraph(
      'Sobre os dados · Texto',
      'MapBiomas, coleção 11, 30 m, {anoInicial} e {anoFinal}. Vegetação nativa: formações florestal, savânica, campestre e herbáceo-arbustiva, mangue, floresta alagável, restingas, campo alagado e apicum. Agropecuária inclui áreas de lavoura e pasto misturados.',
      ANOS,
    ),
  },
})

export const TERRITORIOS_FOGO = defineCopy({
  id: 'territoriosFogo',
  name: 'Territórios · Fogo',
  description: tabDescription(
    'Fogo',
    'a pergunta, a legenda da área queimada ("Número · Unidade"), as frases de quando nada queimou ("Resposta · Sem fogo") e de quando não há dado ("Resposta · Sem dado")',
    `"Resposta · Comparação", ${SUMMARY_FIELDS}`,
  ),
  fields: {
    pergunta: line('Pergunta', 'Como o fogo afetou {territorio} ao longo do tempo?', TERRITORIO),
    unidade: line('Número · Unidade', 'da área queimou ao menos uma vez entre {anoInicial} e {anoFinal}', ANOS),
    // LEGACY, see the note at the top.
    respostaComparacao: line(
      'Resposta · Comparação',
      'Para esse mesmo período, {percentualCaatinga} da Caatinga queimou ao menos uma vez.',
      { percentualCaatinga: 'parte da Caatinga que queimou ao menos uma vez' },
    ),
    respostaNenhum: line('Resposta · Sem fogo', 'Nenhuma área queimada registrada de {anoInicial} a {anoFinal}.', ANOS),
    respostaSemDado: line('Resposta · Sem dado', 'Sem dado de fogo aqui.'),
    porqueTitulo: line('Por que importa · Título', 'Por que o fogo importa?'),
    porqueTexto: paragraph('Por que importa · Texto', 'O fogo é um dos principais fatores de mudança na cobertura vegetal e pode contribuir para a {termo}.', TERMO),
    porqueTermo: line('Por que importa · Palavra', 'liberação de CO₂ para a atmosfera'),
    ...glossaryTerm('Queimadas', 'Entenda como o fogo muda a vegetação e libera o carbono guardado.', 'Entender as queimadas'),
    fonte: line('Fonte dos dados', 'MapBiomas Fogo, coleção 3'),
    // LEGACY, see the note at the top: this field and the "Sobre os dados" ones below it.
    resumoTitulo: line('Resumo · Título do cartão', 'Área que já queimou'),
    sobreTitulo: line('Sobre os dados · Título', 'Fogo'),
    sobreTexto: paragraph(
      'Sobre os dados · Texto',
      'MapBiomas Fogo, coleção 3, 30 m, {anoInicial} a {anoFinal}. Frequência: número de anos com cicatriz de fogo. Área queimada anual: área com cicatriz de fogo no ano.',
      ANOS,
    ),
  },
})

export const TERRITORIOS_CHUVA = defineCopy({
  id: 'territoriosChuva',
  name: 'Territórios · Chuva',
  description: tabDescription(
    'Chuva',
    'a pergunta, as frases de quando falta o dado do último ano ("Resposta · Sem dado do ano") ou toda a série ("Resposta · Sem dado")',
    `"Número · …", "Resposta · …" (exceto "Sem dado do ano" e "Sem dado"), ${SUMMARY_FIELDS}`,
  ),
  fields: {
    pergunta: line('Pergunta', '{anoFinal} foi um ano seco ou chuvoso aqui?', ANO_FINAL),
    // LEGACY, see the note at the top: the two "Número · …" fields and every
    // "Resposta · …" one but "Sem dado do ano" and "Sem dado", still read.
    unidade: line('Número · Unidade', 'mm de chuva'),
    unidadeMedia: line('Número · Unidade, sem dado do ano', 'mm por ano, em média'),
    respostaChuvoso: line(
      'Resposta · Ano chuvoso',
      'A chuva ficou {percentual} acima da média do território ({media} mm), sendo considerado um ano chuvoso.',
      { percentual: 'distância da média', ...MEDIA },
    ),
    respostaSeco: line(
      'Resposta · Ano seco',
      'A chuva ficou {percentual} abaixo da média do território ({media} mm), sendo considerado um ano seco.',
      { percentual: 'distância da média', ...MEDIA },
    ),
    respostaNormal: line(
      'Resposta · Ano normal',
      'A chuva ficou próxima da média do território ({media} mm), sendo considerado um ano normal.',
      MEDIA,
    ),
    respostaClasse: line(
      'Resposta · Chuvoso abaixo da média ou seco acima dela',
      'Ano considerado {classe}; a média do território é {media} mm.',
      { classe: '"seco" ou "chuvoso"', ...MEDIA },
    ),
    respostaSemAno: line('Resposta · Sem dado do ano', 'Sem dado de {anoFinal} aqui.', ANO_FINAL),
    respostaComparacao: line(
      'Resposta · Comparação',
      'Essa média é {comparacao} à da Caatinga ({mediaCaatinga} mm).',
      { comparacao: '"superior", "inferior" ou "próxima"', mediaCaatinga: 'média anual da Caatinga, em mm' },
    ),
    respostaSemDado: line('Resposta · Sem dado', 'Sem dado de chuva aqui.'),
    porqueTitulo: line('Por que importa · Título', 'Por que a chuva é relevante na absorção de carbono?'),
    porqueTexto: paragraph('Por que importa · Texto', 'Na Caatinga, a chuva é um dos principais fatores que regulam a {termo}.', TERMO),
    porqueTermo: line('Por que importa · Palavra', 'fotossíntese'),
    ...glossaryTerm('Fotossíntese', 'Entenda como a chuva ajuda a planta a tirar carbono do ar.', 'Entender a fotossíntese'),
    fonte: line('Fonte dos dados', 'CHIRPS v3 (Funk et al., 2026)'),
    // LEGACY, see the note at the top: this field and the "Sobre os dados" ones below it.
    resumoTitulo: line('Resumo · Título do cartão', 'Chuva'),
    sobreTitulo: line('Sobre os dados · Título', 'Chuva'),
    sobreTexto: paragraph(
      'Sobre os dados · Texto',
      'CHIRPS v3, 5,6 km, de {anoInicial} a {anoFinal}. Seco, normal e chuvoso: terços dos anos do próprio território.',
      ANOS,
    ),
  },
})

// LEGACY, see the note at the top.
export const TERRITORIOS_SOBRE_DADOS = defineCopy({
  id: 'territoriosSobreDados',
  name: 'Territórios · Sobre os dados',
  description:
    'LEGADO: nenhum campo deste tipo aparece mais no Recorte Territorial (/territorios). Era a parte comum de "Sobre os dados", que fechava o resumo, retirado da página; a fonte de cada aba fica no tipo da aba. O tipo fica declarado porque o provisionamento grava o tipo inteiro. Há uma única entrada deste tipo, e ela pode ficar como está; não crie outra.',
  fields: {
    titulo: line('Título', 'Sobre os dados'),
    unidadesTitulo: line('Unidades · Título', 'Unidades'),
    unidadesTexto: paragraph(
      'Unidades · Texto',
      't C é tonelada de carbono; 1 t C equivale a 3,67 t de CO₂. CO₂e soma ao CO₂ outros gases de efeito estufa, como metano e óxido nitroso.',
    ),
    comparacaoTitulo: line('Comparação · Título', 'Comparação com a Caatinga'),
    comparacaoTexto: paragraph(
      'Comparação · Texto',
      'Mesmas fontes e mesmo cálculo; no bioma, fluxo, uso da terra e fogo a 100 m. Perto: diferença menor que 10%.',
    ),
    ponto: line('Nota · Valor de um ponto', 'Aqui, valor de um ponto do território.'),
    escala: line('Nota · Cálculo em quadrados maiores', 'Aqui, calculado a {metros} m.', {
      metros: 'lado do quadrado usado no cálculo, em metros',
    }),
  },
})

// The story's types under the keys storyScript() reads them by, in the order
// of the tabs; lib/content/site/types.ts registers them for provisioning.
// `sobre` is LEGACY (see the note at the top).
export const TERRITORIOS_COPY = {
  apresentacao: TERRITORIOS_APRESENTACAO,
  territorio: TERRITORIOS_TERRITORIO,
  chuva: TERRITORIOS_CHUVA,
  uso: TERRITORIOS_USO,
  fogo: TERRITORIOS_FOGO,
  estoque: TERRITORIOS_ESTOQUE,
  fluxo: TERRITORIOS_FLUXO,
  sobre: TERRITORIOS_SOBRE_DADOS,
}

export type TerritoriosCopy = { [Key in keyof typeof TERRITORIOS_COPY]: Copy<(typeof TERRITORIOS_COPY)[Key]> }

// The copy the story ships with: what it shows without Contentful.
export function territoriosCopyDefaults(): TerritoriosCopy {
  const copy = {} as Record<string, unknown>

  for (const [key, type] of Object.entries(TERRITORIOS_COPY)) copy[key] = copyDefaults(type as CopyType)

  return copy as TerritoriosCopy
}
