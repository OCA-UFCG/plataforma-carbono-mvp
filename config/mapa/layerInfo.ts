// Content of the layer sheet (LayerInfoCard): what the layer shows, the reading
// cautions and the technical sheet. Kept apart from layerMeta.ts, whose short
// `description` also feeds the report form and the panel search.
//
// A field that has not been checked against the producer is left out rather
// than filled with a guess: the sheet hides what it does not have. The unit
// comes from layers.json, so it is not repeated here.

export interface LayerInfo {
  /** What the layer shows, one or two sentences. */
  summary: string
  /** What changes the reading of the values; shown before the sheet. */
  cautions?: string[]
  /** Time covered, as the chip and the sheet show it ("1985-2023"). */
  period?: string
  resolution?: string
  /** Share of the Caatinga with data, in percent; drawn as a bar, so the
   *  cautions do not repeat it. */
  coverage?: number
  /** Producer and product, longer than layerMeta's `source`. */
  source: string
  method?: string
  license?: { label: string; url: string }
  /** Reference of the data, as the producer asks when it does; `{acesso}`
   *  becomes today's date. */
  citation?: string
  /** Page of the Comunicação area about the layer's subject, once it exists. */
  learnMore?: { href: string; label: string }
}

const INVENTORY_SOURCE = 'Quarto Inventário Nacional de Emissões e Remoções Antrópicas de Gases de Efeito Estufa, setor LULUCF (MCTI)'
const INVENTORY_PAST_VEGETATION = 'Valores da vegetação natural pretérita, sem desconto do uso atual da terra.'
const INVENTORY_GAP = 'A área sem dado fica no oeste e no sudoeste do bioma.'
const INVENTORY_PER_CLASS = 'Valor fixo por fitofisionomia da vegetação natural pretérita.'
const CC_BY_NC_SA = { label: 'CC BY-NC-SA 4.0', url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br' }
const FABDEM_LICENSE_NOTE = 'A licença CC BY-NC-SA 4.0 restringe o uso a fins não comerciais e exige a mesma licença para dados derivados.'
const CC_BY = { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.pt-br' }
// NASA's data use guidance puts the data of its missions under CC0.
const CC0 = { label: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br' }
const COPERNICUS_DEM = 'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.'
const INVENTORY_CITATION = 'Brasil. Ministério da Ciência, Tecnologia e Inovações (2020). Quarto Inventário Nacional de Emissões e Remoções Antrópicas de Gases de Efeito Estufa, Relatório de Referência, Setor Uso da Terra, Mudança do Uso da Terra e Florestas. Brasília: MCTI.'
const MOD17_CITATION = 'Running, S., & Zhao, M. (2021). MODIS/Terra Net Primary Production Gap-Filled Yearly L4 Global 500m SIN Grid V061. NASA Land Processes Distributed Active Archive Center. https://doi.org/10.5067/MODIS/MOD17A3HGF.061'
const MOD13_CITATION = 'Didan, K. (2021). MODIS/Terra Vegetation Indices 16-Day L3 Global 250m SIN Grid V061. NASA Land Processes Distributed Active Archive Center. https://doi.org/10.5067/MODIS/MOD13Q1.061'
const ESA_CITATION = 'Santoro, M., & Cartus, O. (2025). ESA Biomass Climate Change Initiative (Biomass_cci): Global datasets of forest above-ground biomass for the years 2007, 2010, 2015, 2016, 2017, 2018, 2019, 2020, 2021 and 2022, v6.0. NERC EDS Centre for Environmental Data Analysis. https://doi.org/10.5285/95913ffb6467447ca72c4e9d8cf30501'
const ESA_LICENSE = { label: 'Termos ESA CCI', url: 'https://artefacts.ceda.ac.uk/licences/specific_licences/esacci_biomass_terms_and_conditions_v2.pdf' }
const GFW_CITATION = 'Harris, N. L., et al. (2021). Global maps of twenty-first century forest carbon fluxes. Nature Climate Change, 11, 234-240. https://doi.org/10.1038/s41558-020-00976-6. Acessado em {acesso} pelo Global Nature Watch.'
const FABDEM_CITATION = 'Hawker, L., Uhe, P., Paulo, L., Sosa, J., Savage, J., Sampson, C., & Neal, J. (2022). A 30 m global map of elevation with forests and buildings removed. Environmental Research Letters, 17, 024016. https://doi.org/10.1088/1748-9326/ac4d4f. FABDEM is ' + COPERNICUS_DEM
const INVENTORY_LAYER = {
  period: 'Mapa único', resolution: '100 m', coverage: 96, source: INVENTORY_SOURCE, citation: INVENTORY_CITATION,
}
const INVENTORY_POOL_CAUTIONS = [INVENTORY_PER_CLASS, INVENTORY_PAST_VEGETATION, INVENTORY_GAP]
const BRDWGD_SOURCE = 'BR-DWGD, Brazilian Daily Weather Gridded Data (Xavier et al., 2022)'
const BRDWGD_CITATION = 'Xavier, A. C., Scanlon, B. R., King, C. W., & Alves, A. I. (2022). New improved Brazilian daily weather gridded data (1961-2020). International Journal of Climatology, 42(16), 8390-8404. https://doi.org/10.1002/joc.7731'
// No license: the authors' README only asks for the citation, and the CC BY 4.0
// some catalogs list is not theirs.
const BRDWGD_LAYER = { period: '1961-2025', resolution: '11 km', source: BRDWGD_SOURCE, citation: BRDWGD_CITATION }
const CHIRPS3_CITATION = 'Funk, C., Peterson, P., Harrison, L., et al. (2026). The Climate Hazards Center Infrared Precipitation with Stations, Version 3. Scientific Data, 13, 718. https://doi.org/10.1038/s41597-026-07096-4. Dados: Climate Hazards Center (2025), https://doi.org/10.15780/G2JQ0P, acessados em {acesso}.'
const ANNUAL_MEAN = 'A média anual esconde a grande variação entre a estação chuvosa e a seca.'
const GFW_SOURCE = 'Global Forest Watch, fluxos de carbono florestal, modelo v1.4.2 (Harris et al., 2021; Gibbs et al., 2025)'
const GFW_EXTENT = 'Só entram áreas com dossel acima de 30% em 2000, de árvores com mais de 5 m, ou com ganho de cobertura de 2000 a 2020.'
const GFW_LOW_VEGETATION = 'A vegetação mais baixa ou mais aberta da Caatinga fica fora desse critério e não é contabilizada.'
const GFW_MODELLED = 'Estimativa por modelo, com imagens de satélite e taxas de referência, sem medição em campo.'
const GFW_TOWERS = 'Em cinco torres de fluxo na Caatinga, a remoção líquida medida foi de 7,7 t C/ha por ano, em média (Mendes et al., 2025).'

// Municipal emissions (config/emissoes/emissoes.json). The SEEG data carry no
// open license on the producer's pages (its platform reads "Todos os direitos
// reservados"), so the sheet names the source and leaves the license out. The
// access date is the day of the query the file was built from, not today.
const SEEG_SOURCE = 'SEEG, Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa, coleção 14.0 (Observatório do Clima)'
const SEEG_CITATION = 'SEEG. Sistema de Estimativas de Emissões e Remoções de Gases de Efeito Estufa, coleção 14.0. Observatório do Clima. https://plataforma.seeg.eco.br. Acessado em 25/10/2026.'
const CT_SOURCE = 'Climate TRACE, inventário de emissões, versão 5.11.0'
const CT_CITATION = 'Climate TRACE (2026). Climate TRACE Emissions Inventory, version 5.11.0. https://climatetrace.org. Acessado em 25/10/2026.'
const EMISSIONS_WHOLE = 'Valores do município inteiro, mesmo onde parte dele fica fora da Caatinga, por hectare da sua área oficial (IBGE, 2022); por estado e no bioma, soma dos municípios de predominância Caatinga e das suas áreas.'
const EMISSIONS_AR6 = 'CO2 equivalente com o potencial de aquecimento global de 100 anos do AR6; o site do SEEG mostra por padrão o do AR5.'
// What gross and net hold follows the SEEG 13 MUT methodology note (written
// for collection 13; collection 14 has no note yet, so its method is assumed
// unchanged) and the CTrees forestry methodology with the 5.11 changelog; the
// confidence levels are the API's 2025 records for a sample of Caatinga
// municipalities (DOCUMENTACAO.md). The method rows cover land use only, so
// the all-sector sheets leave them out.
const SEEG_METHOD = 'Mapas anuais de uso e cobertura do MapBiomas combinados com os estoques de carbono e as taxas de remoção do Quarto Inventário Nacional (nota metodológica SEEG 13).'
const CT_GROSS_METHOD = 'Carbono da biomassa viva (mapas da CTrees) multiplicado pela fração desmatada, degradada ou queimada de cada célula de 1 km e por um fator de emissão; área queimada do MODIS (MCD64) e perda florestal por fogo (Hansen/UMD); reservatórios pelo Tier 1 do IPCC.'
const CT_NET_METHOD = 'Variação anual de mapas de biomassa viva da CTrees, de 1 km, feitos por aprendizado de máquina com lidar de satélite (GEDI e ICESat-2), radar e imagens ópticas; carbono do solo das lavouras pelo modelo SALUS; reservatórios pelo Tier 1 do IPCC.'
const SEEG_LAYER = { period: '1990-2025', resolution: 'Município', source: SEEG_SOURCE, citation: SEEG_CITATION }
const CT_LAYER = { period: '2021-2025', resolution: 'Município', source: CT_SOURCE, license: CC_BY, citation: CT_CITATION }
const SEEG_GROSS_LAND = 'As emissões brutas do uso da terra são as que o inventário nacional contabiliza: mudança para usos com menos carbono por hectare, como a conversão de vegetação nativa, perda de carbono do solo e queima dos resíduos do desmatamento.'
const SEEG_NO_NCI = 'Ficam fora as queimadas em vegetação nativa não desmatada, que o inventário nacional não contabiliza e o SEEG publica à parte como emissões não contabilizadas no inventário (NCI); o fogo ligado ao desmatamento está incluído.'
const SEEG_REMOVALS = 'As remoções vêm da vegetação secundária, das áreas protegidas, das mudanças de uso que aumentam o estoque e de parte do carbono do solo, calculadas com valores fixos por hectare do Quarto Inventário Nacional; a série varia só com as áreas mapeadas a cada ano.'
const SEEG_STEPS = 'No SEEG, a energia passa a ser atribuída quase toda aos municípios em 2007, e os processos industriais aparecem em 2015, com zero em 2019 e em 2023; a série tem degraus nesses anos.'
const SEEG_NEGATIVE_WASTE = 'O SEEG registra emissão negativa na disposição final de resíduos de alguns municípios, e em dois deles a emissão bruta total fica abaixo de zero.'
const SEEG_2025 = 'As emissões brutas do uso da terra caem 17% de 2024 para 2025 no conjunto dos municípios, e o SEEG não informa se 2025 é preliminar.'
const CT_FIRE = 'Inclui o fogo em floresta, vegetação arbustiva e áreas úmidas, sem separar o ligado ao desmatamento, contado como CO2 no ano do fogo; a rebrota aparece só nas emissões líquidas, e a queima de lavouras fica na agropecuária.'
const CT_GROSS_CONFIDENCE = 'A confiança que o Climate TRACE atribui às emissões brutas varia de muito baixa a alta entre os municípios.'
const CT_BALANCE = 'O saldo é a variação anual do estoque de biomassa viva, que já inclui as perdas por desmatamento, degradação e fogo e o crescimento da vegetação; por isso não se soma às emissões brutas.'
const CT_NET_CONFIDENCE = 'No registro de 2025, o Climate TRACE classifica como muito baixa a confiança no saldo de biomassa em todos os municípios de uma amostra da Caatinga. No conjunto dos municípios, as emissões líquidas do uso da terra vão de -388 Mt CO2e em 2022 a +3 Mt CO2e em 2025.'
const CT_REVISIONS = 'O saldo é revisto a cada versão do Climate TRACE; da 5.10 para a 5.11, o de 2021 na Caatinga passou de +277 para -30 Mt CO2e.'
const CT_EXCLUDED = 'Sem aviação e navegação internacionais e sem a produção e o transporte de petróleo e gás em terra do Brasil inteiro, que o Climate TRACE põe em Pintadas (BA).'
const CT_UNSOURCED = 'O Climate TRACE distribui aos municípios, por critérios próprios, emissões sem fonte identificada, de 13 a 15 Mt CO2e por ano no conjunto dos 1.095.'

const EMISSIONS_INFO: Record<string, LayerInfo> = {
  emissoes_uso_brutas_seeg: {
    summary: 'Emissões de gases de efeito estufa por mudança de uso da terra e florestas, sobretudo desmatamento, em toneladas de CO2 equivalente por hectare.',
    cautions: [EMISSIONS_WHOLE, SEEG_GROSS_LAND, SEEG_NO_NCI, SEEG_2025, EMISSIONS_AR6],
    ...SEEG_LAYER,
    method: SEEG_METHOD,
  },
  emissoes_uso_liquidas_seeg: {
    summary: 'Emissões menos remoções de gases de efeito estufa por mudança de uso da terra e florestas, em toneladas de CO2 equivalente por hectare; valores negativos indicam remoção líquida.',
    cautions: [EMISSIONS_WHOLE, SEEG_GROSS_LAND, SEEG_REMOVALS, SEEG_NO_NCI, SEEG_2025, EMISSIONS_AR6],
    ...SEEG_LAYER,
    method: SEEG_METHOD,
  },
  emissoes_uso_brutas_ct: {
    summary: 'Emissões de gases de efeito estufa por desmatamento, degradação, fogo em vegetação e reservatórios, no ano em que ocorrem, em toneladas de CO2 equivalente por hectare.',
    cautions: [EMISSIONS_WHOLE, CT_FIRE, CT_GROSS_CONFIDENCE],
    ...CT_LAYER,
    method: CT_GROSS_METHOD,
  },
  emissoes_uso_liquidas_ct: {
    summary: 'Saldo de gases de efeito estufa do uso da terra: variação do estoque de biomassa viva, carbono do solo das lavouras e reservatórios, em toneladas de CO2 equivalente por hectare; valores negativos indicam remoção líquida.',
    cautions: [EMISSIONS_WHOLE, CT_BALANCE, CT_NET_CONFIDENCE, CT_REVISIONS],
    ...CT_LAYER,
    method: CT_NET_METHOD,
  },
  emissoes_total_brutas_seeg: {
    summary: 'Emissões de gases de efeito estufa de todos os setores (agropecuária, energia, uso da terra, processos industriais e resíduos), em toneladas de CO2 equivalente por hectare.',
    cautions: [EMISSIONS_WHOLE, SEEG_STEPS, SEEG_NEGATIVE_WASTE, SEEG_GROSS_LAND, SEEG_NO_NCI, EMISSIONS_AR6],
    ...SEEG_LAYER,
  },
  emissoes_total_liquidas_seeg: {
    summary: 'Emissões menos remoções de gases de efeito estufa de todos os setores, em toneladas de CO2 equivalente por hectare; valores negativos indicam remoção líquida.',
    cautions: [EMISSIONS_WHOLE, SEEG_STEPS, SEEG_GROSS_LAND, SEEG_REMOVALS, SEEG_NEGATIVE_WASTE, SEEG_NO_NCI, EMISSIONS_AR6],
    ...SEEG_LAYER,
  },
  emissoes_total_brutas_ct: {
    summary: 'Emissões de gases de efeito estufa de todos os setores, com as emissões brutas do uso da terra, em toneladas de CO2 equivalente por hectare.',
    cautions: [EMISSIONS_WHOLE, CT_FIRE, CT_GROSS_CONFIDENCE, CT_UNSOURCED, CT_EXCLUDED],
    ...CT_LAYER,
  },
  emissoes_total_liquidas_ct: {
    summary: 'Emissões de gases de efeito estufa de todos os setores, com o saldo do uso da terra, em toneladas de CO2 equivalente por hectare; valores negativos indicam remoção líquida.',
    cautions: [EMISSIONS_WHOLE, CT_BALANCE, CT_NET_CONFIDENCE, CT_REVISIONS, CT_UNSOURCED, CT_EXCLUDED],
    ...CT_LAYER,
  },
}

export const LAYER_INFO: Record<string, LayerInfo> = {
  bioma: {
    summary: 'Limite oficial do bioma Caatinga, com 862.818 km², do mapeamento de biomas do IBGE na escala 1:250.000.',
    period: '2019',
    resolution: '1:250.000',
    source: 'IBGE, Biomas e Sistema Costeiro-Marinho do Brasil (2019)',
    citation: 'IBGE (2019). Biomas e sistema costeiro-marinho do Brasil: compatível com a escala 1:250 000. Rio de Janeiro: IBGE. Relatórios Metodológicos, v. 45.',
  },
  estados: {
    summary: 'Estados com municípios de Caatinga predominante (AL, BA, CE, MG, PB, PE, PI, RN e SE), 9 ao todo, recortados no limite do bioma.',
    cautions: ['Cada polígono é a porção do estado inserida na Caatinga.'],
    period: '2022',
    source: 'IBGE, malha territorial de 2022',
  },
  municipios: {
    summary: 'Municípios em que a Caatinga é o bioma predominante, segundo a classificação do IBGE de 2024, 1.095 ao todo, com o território inteiro.',
    cautions: [
      'Nos municípios de borda, os valores incluem a parte fora da Caatinga.',
      'A Caatinga presente em outros 114 municípios, cerca de 3,4% do bioma, fica sem polígono municipal.',
    ],
    period: '2022',
    source: 'IBGE, malha municipal de 2022 e bioma predominante por município (2024)',
  },
  terras_indigenas: {
    summary: 'Terras indígenas com perímetro georreferenciado na base da Funai e mais da metade da área no bioma, 46 ao todo, recortadas no limite dele.',
    cautions: ['Vão da fase delimitada à regularizada, incluindo reservas indígenas em aquisição; nenhuma está em estudo.'],
    period: 'Outubro de 2026',
    source: 'Funai, base de terras indígenas',
  },
  quilombolas: {
    summary: 'Territórios quilombolas com perímetro delimitado no processo de regularização do Incra, do relatório técnico de identificação e delimitação (RTID) ao título, e mais da metade da área no bioma, 84 ao todo, recortados no limite dele.',
    cautions: ['Estar no mapa não significa titulação concluída; só 7 estão titulados por inteiro, e 30 contam apenas com o RTID.'],
    period: 'Outubro de 2026',
    source: 'Incra, acervo fundiário (Áreas de Quilombolas)',
  },
  assentamentos: {
    summary: 'Projetos de assentamento da reforma agrária no cadastro do Incra com mais da metade da área no bioma, recortados no limite dele.',
    period: 'Outubro de 2026',
    source: 'Incra, acervo fundiário (Assentamento Brasil)',
  },
  uc_protecao_integral: {
    summary: 'Unidades de conservação de proteção integral do cadastro nacional (parques, monumentos naturais, refúgios de vida silvestre, estações ecológicas e reservas biológicas) com mais da metade da área no bioma, 79 ao todo, recortadas no limite dele.',
    period: 'Agosto de 2025',
    source: 'MMA, Cadastro Nacional de Unidades de Conservação (CNUC)',
  },
  uc_uso_sustentavel: {
    summary: 'Unidades de conservação de uso sustentável do cadastro nacional (áreas de proteção ambiental, reservas particulares do patrimônio natural, áreas de relevante interesse ecológico, florestas, reservas de desenvolvimento sustentável e reservas extrativistas) com mais da metade da área no bioma, 198 ao todo, recortadas no limite dele.',
    cautions: [
      'As áreas de proteção ambiental admitem ocupação humana e terras privadas, e as maiores abrangem vários municípios.',
      'No cadastro, 24 das 136 reservas particulares do patrimônio natural têm só um círculo com a área decretada, sem o contorno do imóvel.',
    ],
    period: 'Agosto de 2025',
    source: 'MMA, Cadastro Nacional de Unidades de Conservação (CNUC)',
  },
  areas_monitoramento: {
    summary: 'Sítios em área de Caatinga com torre de fluxo, 5 ao todo, que mediram as trocas de CO2, água e energia entre a vegetação e a atmosfera pelo método de covariância de vórtices.',
    cautions: ['As medições foram campanhas entre 2011 e 2020.'],
    period: '2011-2020',
    source: 'Mendes et al. (2025), Agricultural and Forest Meteorology 369, 110573',
    citation: 'Mendes, K. R., et al. (2025). The caatinga dry tropical forest: A highly efficient carbon sink in South America. Agricultural and Forest Meteorology, 369, 110573. https://doi.org/10.1016/j.agrformet.2025.110573',
  },

  estoque_carbono: {
    ...INVENTORY_LAYER,
    summary: 'Carbono somado dos cinco reservatórios do Quarto Inventário Nacional: biomassa aérea e subterrânea, madeira morta, serrapilheira e solo a 0-30 cm.',
    cautions: [INVENTORY_PAST_VEGETATION, 'O solo responde por 46% do total.', INVENTORY_GAP],
    method: 'Valor fixo por fitofisionomia nos reservatórios da vegetação; no solo, por combinação de tipo de solo e vegetação nativa (Bernoux et al., 2002).',
  },
  estoque_c_agb: {
    ...INVENTORY_LAYER,
    summary: 'Carbono na biomassa viva acima do solo.',
    cautions: INVENTORY_POOL_CAUTIONS,
  },
  estoque_c_bgb: {
    ...INVENTORY_LAYER,
    summary: 'Carbono nas raízes vivas.',
    cautions: INVENTORY_POOL_CAUTIONS,
  },
  estoque_c_dw: {
    ...INVENTORY_LAYER,
    summary: 'Carbono em troncos e galhos mortos, em pé ou caídos.',
    cautions: INVENTORY_POOL_CAUTIONS,
  },
  estoque_c_litter: {
    ...INVENTORY_LAYER,
    summary: 'Carbono na camada de folhas, galhos finos e outros restos vegetais sobre o solo.',
    cautions: INVENTORY_POOL_CAUTIONS,
  },
  estoque_c_solo: {
    ...INVENTORY_LAYER,
    summary: 'Carbono orgânico do solo a 0-30 cm, com valor de referência fixo por combinação de tipo de solo e vegetação nativa.',
    cautions: [
      'Sem desconto do uso atual da terra.',
      'Estima o mesmo reservatório que a camada do MapBiomas, por outro método, e as duas não se somam.',
      INVENTORY_GAP,
    ],
    method: 'Medianas de Bernoux et al. (2002) por tipo de solo e vegetação.',
  },
  solo_carbono: {
    summary: 'Carbono orgânico do solo a 0-30 cm, um mapa por ano de 1985 a 2023.',
    cautions: ['A maioria das amostras foi coletada entre 1995 e 2014, o que pede cautela ao comparar anos.'],
    period: '1985-2023',
    resolution: '30 m',
    source: 'MapBiomas Solo, coleção 2',
    method: 'Aprendizado de máquina a partir de 12,6 mil pontos com estoque medido e de mais de 100 variáveis ambientais.',
  },
  solo_carbono_embrapa: {
    summary: 'Teor de carbono orgânico do solo, em gramas por quilo de solo.',
    cautions: ['Convertê-lo em estoque exigiria a densidade do solo e a espessura da camada, que o produto não traz, por isso o valor não se compara diretamente aos mapas em t C/ha.'],
    resolution: '928 m',
    source: 'Embrapa',
  },

  biomassa_gedi: {
    summary: 'Biomassa aérea seca, média de cada célula incluindo as áreas não florestais, estimada com as medições do lidar GEDI, na Estação Espacial Internacional.',
    cautions: ['O carbono corresponde a 47% da biomassa seca, fração padrão do IPCC.'],
    period: 'Abr. 2019 a ago. 2021',
    resolution: '1 km',
    coverage: 70,
    source: 'NASA GEDI L4B, versão 2',
    license: CC0,
    citation: 'Dubayah, R. O., Armston, J., Healey, S. P., Yang, Z., Patterson, P. L., Saarela, S., Stahl, G., Duncanson, L., & Kellner, J. R. (2022). GEDI L4B Gridded Aboveground Biomass Density, Version 2. ORNL Distributed Active Archive Center. https://doi.org/10.3334/ORNLDAAC/2017',
  },
  biomassa_esa_lenhosa: {
    summary: 'Biomassa aérea seca das partes lenhosas das árvores vivas, sem o estrato herbáceo, um mapa por ano em 2007, 2010 e de 2015 a 2022.',
    cautions: ['Onde o produto estima biomassa zero, o pixel fica sem dado.'],
    period: '2007, 2010, 2015-2022',
    resolution: '100 m',
    coverage: 68,
    source: 'ESA Climate Change Initiative, Biomass v6.0',
    method: 'Radar de satélite calibrado com lidar.',
    license: ESA_LICENSE,
    citation: ESA_CITATION,
  },
  biomassa_esa_territorial: {
    summary: 'Biomassa aérea seca da camada ESA CCI de vegetação lenhosa, com valor zero onde o produto estima biomassa zero, um mapa por ano em 2007, 2010 e de 2015 a 2022.',
    cautions: ['Expressa a densidade média de todo o território, comparável à do GEDI, que também inclui áreas não florestais.'],
    period: '2007, 2010, 2015-2022',
    resolution: '100 m',
    source: 'ESA Climate Change Initiative, Biomass v6.0',
    license: ESA_LICENSE,
    citation: ESA_CITATION,
  },
  biomassa_spawn: {
    summary: 'Carbono na biomassa aérea viva, lenhosa e herbácea, em 2010, de um mapa global que harmoniza mapas de biomassa de árvores, campos e lavouras.',
    cautions: ['A parte lenhosa vem do GlobBiomass, convertida em carbono por teores próprios de cada clima e grupo de plantas (Martin et al., 2018).'],
    period: '2010',
    resolution: '300 m',
    source: 'Spawn et al. (2020), Scientific Data 7, 112',
    license: CC0,
    citation: 'Spawn, S. A., & Gibbs, H. K. (2020). Global Aboveground and Belowground Biomass Carbon Density Maps for the Year 2010. ORNL DAAC, Oak Ridge, Tennessee, USA. https://doi.org/10.3334/ORNLDAAC/1763',
  },
  altura_dossel: {
    summary: 'Altura da vegetação acima do solo, estimada por rede neural a partir de imagens de satélite de alta resolução, 80% delas de 2018 a 2020.',
    cautions: [
      'O erro absoluto médio reportado é de 2,8 m e chega a 5,1 m no teste em São Paulo, o que pesa na vegetação baixa da Caatinga.',
      'A plataforma calcula as estatísticas com a média em células de 30 m.',
    ],
    period: '2018-2020',
    resolution: '1 m',
    source: 'Meta e World Resources Institute (Tolan et al., 2024), Remote Sensing of Environment 300, 113888',
    method: 'Rede neural calibrada com lidar aerotransportado e com o lidar GEDI.',
    license: CC_BY,
    citation: 'Meta e World Resources Institute (WRI) (2024). High Resolution Canopy Height Maps (CHM). Source imagery for CHM © 2016 Maxar. Acessado em {acesso} em https://registry.opendata.aws/dataforgood-fb-forests',
  },

  gpp_modis: {
    summary: 'Carbono absorvido pela fotossíntese ao longo do ano, antes de descontar a respiração das plantas, um mapa por ano de 2001 a 2025.',
    cautions: ['A comparação com o PML-V2 exige o mesmo ano, até 2023.'],
    period: '2001-2025',
    resolution: '500 m',
    source: 'NASA MODIS, MOD17A3HGF v6.1',
    method: 'Modelo de eficiência no uso da luz (MOD17).',
    license: CC0,
    citation: MOD17_CITATION,
  },
  gpp_pml: {
    summary: 'Carbono absorvido pela fotossíntese ao longo do ano, antes de descontar a respiração das plantas, um mapa por ano de 2001 a 2023.',
    cautions: ['Usa o mesmo índice de área foliar que alimenta o MOD17, por isso a diferença entre as duas estimativas mede só parte da incerteza.'],
    period: '2001-2023',
    resolution: '500 m',
    source: 'PML-V2, versão 018 (Zhang et al., 2019)',
    method: 'Modelo que acopla fotossíntese e transpiração pela abertura dos estômatos.',
    license: CC_BY,
    citation: 'Zhang, Y., Kong, D., Gan, R., Chiew, F. H. S., McVicar, T. R., Zhang, Q., & Yang, Y. (2019). Coupled estimation of 500 m and 8-day resolution global evapotranspiration and gross primary production in 2002-2017. Remote Sensing of Environment, 222, 165-182. https://doi.org/10.1016/j.rse.2018.12.031',
  },
  npp_modis: {
    summary: 'Carbono que fica na vegetação depois de descontada a respiração das plantas, um mapa por ano de 2001 a 2025.',
    cautions: ['Não desconta a decomposição da matéria orgânica nem as perdas por fogo e corte, então não equivale ao balanço de carbono do ecossistema.'],
    period: '2001-2025',
    resolution: '500 m',
    source: 'NASA MODIS, MOD17A3HGF v6.1',
    method: 'Modelo de eficiência no uso da luz (MOD17).',
    license: CC0,
    citation: MOD17_CITATION,
  },
  gfw_netflux: {
    summary: 'Saldo entre emissões e remoções de carbono em áreas florestais, acumulado de 2001 a 2024, em que valores positivos indicam emissão líquida e negativos, remoção líquida.',
    cautions: [GFW_EXTENT, GFW_LOW_VEGETATION, GFW_MODELLED, GFW_TOWERS],
    period: '2001-2024',
    resolution: '30 m',
    coverage: 26,
    source: GFW_SOURCE,
    license: CC_BY,
    citation: GFW_CITATION,
  },
  gfw_emissions: {
    summary: 'Emissões de CO2, CH4 e N2O, em CO2 equivalente, da perda de cobertura arbórea por desmatamento, fogo e outras perturbações que eliminam o dossel, acumuladas de 2001 a 2024.',
    cautions: ['Os reservatórios e os gases variam conforme a causa da perda.', 'Só há dado onde houve perda de cobertura arbórea.', GFW_LOW_VEGETATION, GFW_MODELLED],
    period: '2001-2024',
    resolution: '30 m',
    coverage: 4,
    source: GFW_SOURCE,
    license: CC_BY,
    citation: GFW_CITATION,
  },
  gfw_removals: {
    summary: 'Remoções de CO2 da atmosfera pelo crescimento e pela rebrota da vegetação florestal, na biomassa aérea e nas raízes, acumuladas de 2001 a 2024.',
    cautions: [GFW_EXTENT, GFW_LOW_VEGETATION, GFW_MODELLED, 'A incerteza é maior que a das emissões.'],
    period: '2001-2024',
    resolution: '30 m',
    coverage: 26,
    source: GFW_SOURCE,
    method: 'Taxas que dependem do tipo de floresta, em geral padrões do IPCC por zona ecológica.',
    license: CC_BY,
    citation: GFW_CITATION,
  },

  lulc_mapbiomas: {
    summary: 'Classes de uso e cobertura da terra, mapeadas em imagens Landsat, um mapa por ano de 1985 a 2025.',
    period: '1985-2025',
    resolution: '30 m',
    source: 'MapBiomas, coleção 11',
    method: 'Classificação de imagens Landsat por aprendizado de máquina.',
    license: CC_BY,
    citation: 'Projeto MapBiomas, Coleção 11 da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil, acessado em {acesso} através do link: https://brasil.mapbiomas.org',
  },
  fogo_frequencia: {
    summary: 'Número de anos com fogo em cada pixel, acumulado desde 1985, um mapa por ano de 1985 a 2023.',
    cautions: ['Indica a recorrência do fogo, sem informar área queimada nem intensidade.', 'Áreas que nunca queimaram ficam sem dado.'],
    period: '1985-2023',
    resolution: '30 m',
    source: 'MapBiomas Fogo, coleção 3',
    method: 'Classificação de imagens Landsat por aprendizado de máquina, ano a ano, acumulada desde 1985.',
    license: CC_BY,
  },
  degradacao_terra: {
    summary: 'Classes de degradação da terra em 2021, seis ao todo, de Conservado ao Nível 5, o mais degradado.',
    cautions: ['Na área classificada da Caatinga, 79% está em Conservado e 11% no Nível 4.'],
    period: '2021',
    resolution: '500 m',
    source: 'Bezerra et al. (2026), Remote Sensing 18, 1695',
    license: CC_BY,
    citation: 'Bezerra, U. A., Brito, H. C. de, Oliveira, S. H., Costa, L. D. A., Lourenço, A. M. G., Pérez-Marin, A. M., & Cunha, J. E. (2026). A Gradient-Based Index for Multiscale Mapping of Land Degradation in Brazil. Remote Sensing, 18(11), 1695. https://doi.org/10.3390/rs18111695',
  },

  ndvi_modis: {
    summary: 'Índice de verdor da vegetação, de -0,2 a 1 neste produto, um mapa por ano de 2001 a 2024. Valores mais altos indicam vegetação mais densa e fotossinteticamente ativa.',
    cautions: [ANNUAL_MEAN],
    period: '2001-2024',
    resolution: '250 m',
    source: 'NASA MODIS, MOD13Q1 v6.1',
    method: 'Média anual das composições de 16 dias.',
    license: CC0,
    citation: MOD13_CITATION,
  },
  evi_modis: {
    summary: 'Índice de verdor semelhante ao NDVI, com correção para a atmosfera e o fundo de solo e menor saturação em vegetação densa, um mapa por ano de 2001 a 2024.',
    cautions: [ANNUAL_MEAN],
    period: '2001-2024',
    resolution: '250 m',
    source: 'NASA MODIS, MOD13Q1 v6.1',
    method: 'Média anual das composições de 16 dias.',
    license: CC0,
    citation: MOD13_CITATION,
  },
  chirps_precip: {
    summary: 'Chuva acumulada no ano, um mapa por ano de 1985 a 2024.',
    period: '1985-2024',
    resolution: '5,5 km',
    source: 'CHIRPS v2.0, Climate Hazards Center (UCSB)',
    method: 'Estimativas de satélite combinadas com dados de pluviômetros, em grade de 0,05°.',
    license: CC0,
    citation: 'Funk, C., Peterson, P., Landsfeld, M., Pedreros, D., Verdin, J., Shukla, S., Husak, G., Rowland, J., Harrison, L., Hoell, A., & Michaelsen, J. (2015). The climate hazards infrared precipitation with stations, a new environmental record for monitoring extremes. Scientific Data, 2, 150066. https://doi.org/10.1038/sdata.2015.66',
  },
  chirps3_pr: {
    summary: 'Chuva acumulada no ano, um mapa por ano de 1981 a 2025.',
    period: '1981-2025',
    resolution: '5,6 km',
    source: 'CHIRPS v3, Climate Hazards Center (UCSB)',
    method: 'Estimativas de satélite combinadas com dados de pluviômetros em grade de 0,05°, somadas nas 72 pêntadas do ano.',
    license: CC_BY,
    citation: CHIRPS3_CITATION,
  },
  brdwgd_pr: {
    ...BRDWGD_LAYER,
    summary: 'Chuva acumulada no ano, um mapa por ano de 1961 a 2025.',
    method: 'Chuva diária interpolada das estações pluviométricas em grade de 0,1°, somada no ano.',
  },
  brdwgd_tmed: {
    ...BRDWGD_LAYER,
    summary: 'Temperatura média do ar no ano, média entre a máxima e a mínima diárias, um mapa por ano de 1961 a 2025.',
    cautions: ['É a temperatura do ar, diferente da temperatura de superfície medida por satélite.'],
    method: 'Temperaturas máxima e mínima diárias interpoladas das estações meteorológicas em grade de 0,1°, médias no ano.',
  },
  brdwgd_eto: {
    ...BRDWGD_LAYER,
    summary: 'Evapotranspiração de referência acumulada no ano, a demanda de água da atmosfera sobre uma grama de referência, um mapa por ano de 1961 a 2025.',
    cautions: [
      'Mede a demanda de água da atmosfera; quanto a vegetação de fato perde depende da água disponível no solo.',
      'Em 1972 o vento da base está pela metade o ano inteiro, e a ETo sai cerca de 13% abaixo dos anos vizinhos.',
    ],
    method: 'Penman-Monteith (FAO-56) diário, a partir das variáveis interpoladas em grade de 0,1°, somado no ano.',
  },
  lst_modis: {
    summary: 'Temperatura diurna da superfície terrestre, solo e vegetação, estimada pelo MODIS do satélite Terra perto das 10h30, um mapa por ano de 2001 a 2024.',
    cautions: [
      'Não é a temperatura do ar.',
      'Em 2023 e 2024 a passagem adiantou para cerca de 10h e 9h45, o que pede cautela ao comparar anos.',
    ],
    period: '2001-2024',
    resolution: '1 km',
    source: 'NASA MODIS, MOD11A2 v6.1',
    method: 'Média anual das composições de 8 dias.',
    license: CC0,
    citation: 'Wan, Z., Hook, S., & Hulley, G. (2021). MODIS/Terra Land Surface Temperature/Emissivity 8-Day L3 Global 1km SIN Grid V061. NASA Land Processes Distributed Active Archive Center. https://doi.org/10.5067/MODIS/MOD11A2.061',
  },

  altitude_fabdem: {
    summary: 'Altitude do terreno, em metros, do FABDEM, que parte do Copernicus GLO-30 e remove árvores e edificações por aprendizado de máquina, aproximando a superfície do solo.',
    cautions: [FABDEM_LICENSE_NOTE],
    resolution: '30 m',
    source: 'FABDEM v1.2 (Hawker et al., 2022)',
    license: CC_BY_NC_SA,
    citation: FABDEM_CITATION,
  },
  declividade_fabdem: {
    summary: 'Inclinação do terreno, em porcentagem, calculada a partir do FABDEM.',
    cautions: [FABDEM_LICENSE_NOTE],
    resolution: '30 m',
    source: 'FABDEM v1.2 (Hawker et al., 2022)',
    license: CC_BY_NC_SA,
    citation: FABDEM_CITATION,
  },
  hillshade_fabdem: {
    summary: 'Relevo sombreado do FABDEM, com iluminação simulada vinda do noroeste (azimute de 315°) a 45° de altura, sem exagero vertical e sem valor físico.',
    cautions: [FABDEM_LICENSE_NOTE],
    resolution: '30 m',
    source: 'FABDEM v1.2 (Hawker et al., 2022)',
    license: CC_BY_NC_SA,
    citation: FABDEM_CITATION,
  },
  sombreado_terreno: {
    summary: 'Relevo sombreado do Copernicus GLO-30, modelo de superfície obtido pela missão TanDEM-X entre 2011 e 2015, que inclui a altura da vegetação e das edificações, sem valor físico.',
    resolution: '30 m',
    source: 'Copernicus DEM GLO-30, via Mapterhorn',
    license: { label: 'Licença Copernicus', url: 'https://github.com/mapterhorn/mapterhorn/blob/main/source-catalog/glo30/LICENSE.pdf' },
    citation: 'Copernicus DEM GLO-30, ' + COPERNICUS_DEM + ' Acessado via Mapterhorn.',
  },
  ...EMISSIONS_INFO,
}
