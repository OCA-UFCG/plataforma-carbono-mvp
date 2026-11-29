// Icons of the Territórios report, served from public/images/territorios/icones.
// The Figma exports are used as they come, each tab's filled with its color
// (STEP_COLORS). chuva.svg, uso.svg, fogo.svg and estoque.svg are the icons of
// the tab titles of the report's frames, exported over the REST API (Figma
// 19591:12153, 19591:12353, 19591:12491 and 19591:12726, in 19591:12116,
// 12316, 12454 and 12689); territorio.svg and fluxo.svg, from the earlier tab
// set (19257:5752), draw the same glyphs as those frames. The rest come from
// 19254:37414, 19254:37407 and the type cards' arrow, I19254:37356;19175:9994;
// baixar.svg is Material Symbols "download" (Apache 2.0), white on "Baixar".
// area.svg and link-externo.svg are Material Symbols "crop_free" and
// "open_in_new", and folha.svg "eco"; arvore.svg is the platform's "Nature"
// (public/icons/mapa). aba-anterior.svg and aba-proxima.svg, the arrows of the
// buttons between tabs (Figma 19591:11979), are Material Icons "arrow_back"
// and "arrow_forward" (Apache 2.0) in the anchor color. tela-cheia.svg and
// sair-tela-cheia.svg, the map's fullscreen button (19591:12103), are Material
// Symbols "fullscreen" and "fullscreen_exit" (Apache 2.0), filled #001d27.

import type { StepId } from '@/types/territorios'

const DIR = '/images/territorios/icones'

/** A glyph inside its 24 px box: its file, its own size, and where it sits. */
export interface IconBox {
  src:    string
  width:  number
  height: number
  top:    number
  left:   number
}

const full = (name: string): IconBox => ({ src: `${DIR}/${name}.svg`, width: 24, height: 24, top: 0, left: 0 })

/**
 * The "Air" glyph exports as its inner group, which the design places at an
 * inset of its 24 px frame: 12.5% 8.33% 16.67% 8.33%.
 */
export const STEP_ICONS: Record<StepId, IconBox> = {
  territorio: full('territorio'),
  estoque:    full('estoque'),
  fluxo:      { src: `${DIR}/fluxo.svg`, width: 20, height: 17, top: 3, left: 2 },
  uso:        full('uso'),
  fogo:       full('fogo'),
  chuva:      full('chuva'),
}

/** Each in the color of the control it sits in, one file per state. */
export const UI_ICONS = {
  edit:          `${DIR}/editar.svg`,
  download:      `${DIR}/baixar.svg`,
  share:         `${DIR}/compartilhar.svg`,
  shareDisabled: `${DIR}/compartilhar-desabilitado.svg`,
  locate:        `${DIR}/localizacao.svg`,
  back:          `${DIR}/seta-esquerda.svg`,
  next:          `${DIR}/seta-direita.svg`,
  nextDisabled:  `${DIR}/seta-direita-desabilitada.svg`,
  previousTab:   `${DIR}/aba-anterior.svg`,
  nextTab:       `${DIR}/aba-proxima.svg`,
  forward:       `${DIR}/avancar.svg`,
  open:          `${DIR}/abrir.svg`,
  close:         `${DIR}/fechar.svg`,
  area:          `${DIR}/area.svg`,
  tree:          `${DIR}/arvore.svg`,
  externalLink:  `${DIR}/link-externo.svg`,
  leaf:          `${DIR}/folha.svg`,
  fullscreen:     `${DIR}/tela-cheia.svg`,
  fullscreenExit: `${DIR}/sair-tela-cheia.svg`,
} as const
