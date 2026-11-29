# Territórios report redesign (desktop)

**Source:** Figma `xa66pLY45tAeoT16RJbrMV`, section "Fluxo do recorte territorial (protótipo)" `19591:11848`, read over REST with `FIGMA_TOKEN`. Desktop frames: Paraíba `19591:12020` (Território), `12116` (Chuva), `12316` (Uso da terra), `12454` (Fogo), `12689` (Estoque), `12828` (Fluxo); Campina Grande `19591:12927`, `13013`, `13217`, `13358`, `13583`, `13723`. A4 frames `19591:15361`–`16024` (Paraíba) and `16097`–`16731` (Campina Grande). Handoffs: `19591:16818` (desktop notes), `19591:17198` (A4 notes), `19591:17345` (component behavior, data rules, tokens), `19591:11849` (components).

**Decided by the user (2026-11-27):** "pode começar, siga o Figma, só desktop por enquanto". The frames settle design questions; whatever they do not draw is removed. Mobile (≤ 860 px) gets no design work: it must stay readable, nothing more.

## Intent

The designer rebuilt the /territorios report as a two-column screen: a content column of cards and interactive charts, and a map panel beside it, plus a "Baixar" menu that produces A4 sheets. The report today shows a figure and a sentence per tab, small charts, a "Resumo" tab and a "Baixar" that prints that summary. The redesign gives each tab more figures with the Caatinga beside them, charts the visitor can inspect year by year, and a printable sheet per tab.

## Removed (not drawn)

- The **Resumo** tab, `StorySummary`, its CSS and its "Sobre os dados" block. Their Contentful fields stay declared and become legacy (provisioning puts the whole type, and Contentful refuses to drop a field not omitted first).
- **"Baixar" printing the summary.** It becomes the menu of A4 sheets.
- The **"Por que importa?"** box with a linked word. The **Caatinga Interativa** box replaces it.
- The land use **"Explore no mapa" year switch** (1985 / 2025 buttons). The year comparator on the map replaces it.
- The map's **"Legenda" toggle** on desktop: the legend is always open there.

## Kept although the frames differ

- **The real map (MapLibre, live rasters).** The frames draw a static outline with illustrative fills, and their own notes say "o mapa final usa a imagem … do beta". MapLibre's continuous zoom stays instead of the prototype's four zoom steps.
- **The site header and footer as they are live.** The frames hold an older header ("Glossário", "Resumo territorial").
- **"Compartilhar"** keeps today's behavior (share sheet or copy link); the prototype only shows a notice.
- **The recorte and location badges** keep opening the gallery and the chooser.
- **Municipalities are analyzed whole** (`clippedToBiome: false`). The frames show only a municipality fully inside the biome.

## Calls made by the plan (flag them in the PRs)

1. **Layout scroll.** One page scroll: the map panel is `position: sticky; top: 0; height: 100vh`, and the tab navigation is sticky at the bottom of the content column. This looks like the frames' "rola de forma independente" without nesting a scroll container.
2. **"Fora da Caatinga (não analisada)"** (grey hatched outside part of a state, its legend item and the "7 %" segment of the share bar). The bar and its two legend entries are drawn from `caatingaSharePct`. The hatched area on the map is **not** drawn: the state files are clipped to the biome, so the outside geometry does not exist yet. Follow-up: `scripts/build-recortes.py` writes the outside parts.
3. **Glossary links.** The glossary has no "Bioma Caatinga" and no "Queimadas" term. Those two buttons open `/glossario` without a term until the terms exist.
4. **Source of the Território tab.** The frames say "a definir". The default copy is "IBGE (limites territoriais e limite do bioma)", editable in Contentful.
5. **Counters for indigenous lands, quilombola territories and settlements** count the features whose interior point lies inside the territory. They show for bioma, estado and município; a territory of one of those three types shows none.
6. **The A4 sheet's map** is an SVG of the territory's outline in the tab's color, with a north arrow and a scale bar, not the live raster. The frames' notes say the sheet's colors are illustrative until the Atlas delivers final images.
7. **"ANTERIOR" / "PRÓXIMA"** are not visible in the frames. They go in as visually hidden text before the tab name.
8. **New copy goes to Contentful** for each tab's glossary drawer (`termoTitulo`, `termoTexto`, `termoBotao`) and for the Território tab's box and source. Chart titles and subtitles stay in `config/territorios/storyScript.ts`, as chart titles do today.

## Behavior (from the handoff, desktop)

Values are copied from the handoff; the frames are the visual reference.

### Band, tabs, navigation

- Band: eyebrow "Território" (Rubik 500 14, uppercase in the frame), title (Rubik 600 30), subtitle (Rubik 400 14). Subtitle by type: estado "Recorte {gentílico} dentro da Caatinga" ("Recorte paraibano dentro da Caatinga"); município "Município {da UF}, inteiro dentro da Caatinga" ("Município da Paraíba, inteiro dentro da Caatinga"), or "…, {n%} dentro da Caatinga" when partial; the other types the same way with their unit ("Terra indígena…", feminine "inteira"); bioma "A Caatinga inteira, em nove estados."
- Actions: badges, "Baixar" (filled, download icon and chevron, menu trigger), "Compartilhar"; height 40, right-aligned.
- Tabs nav "Etapas do recorte": Localização + 6 tabs (Território, Chuva, Uso da terra, Fogo, Estoque, Fluxo), item height 52, Inter 14/20 Medium, text `#001d27`, padding 16/12; hover text in the anchor color; active `aria-current=step`, anchor color `#587c22`, 2 px bottom border. Changing tab keeps the territory, writes the address, scrolls the content to the top and moves focus to the tab's title (`tabindex=-1`).
- Tab navigation buttons: grid `1fr 1.8fr`, gap 12, sticky at the bottom of the content column with a `#e6eaeb` top border. Border 1 px `#587c22`, radius 8, padding 10/14; tab name Inter 14/20 in the anchor color; on the next one, the guiding question 14/20. Hover background `#eef3e4`, visible focus. Território's previous is "Localização"; Fluxo has no next.

### Content column

- Side gutter `clamp(16px, 5.6vw, 80px)`, content 754 wide. Tab title: 24 px icon + Rubik 600 24 in the tab's color, then the question (Rubik 500 16).
- Tab colors: Território `#587c22`, Chuva `#2f6f82`, Uso da terra `#8c6239`, Fogo `#c2561f`, Estoque `#27725b`, Fluxo `#4a5d8f`. The color paints the tab's icon and title.
- KPI card, large: label uppercase 12/16, big number (Rubik 700 56; unit Rubik 700 28 beside it), caption 14/20; border 1 px `#526f78`, radius 8, background `#fefefb`, padding 14/16. Two side by side share a height. Number color by theme: anchor `#587c22` (Território), `#27725b` (Estoque, Uso da terra), `#c2561f` (Fogo), `#1b6464` removal and `#8f2a20` emission (Fluxo), `#002b39` reference (Caatinga), class colors in Chuva. Static. The number has an `aria-label` in words ("32 por cento"). "mil" and "milhões" sit in the small unit ("2,7 milhões").
- KPI card, medium: number 36 with unit 20; three in a row in Chuva.
- Icon card: counters Indígenas (`#27725b`), Quilombolas (`#526f78`), Assentamentos (`#002b39`): 22 px icon + uppercase label, number (36), sentence. Zero: number and icon `#94a6ac`, sentence stays plural. 1 → singular; 0 or more than 1 → plural.
- Class tag: pill 13/20, 1 px border, light fill. Rain: seco text `#8f5429` / fill `#f6ece3` / border `#b8794a`; normal `#3d5560` / `#edf1f2` / `#8fa3ab`; chuvoso `#1f5a6b` / `#e1eef1` / `#2f6f82`. Flux: removal `#1b6464` / `#e0f1f1` / `#2a8f8f`; emission `#8f2a20` / `#f8e5e2` / `#c0392b`.
- Caatinga Interativa box: header "CAATINGA INTERATIVA" (leaf icon, Inter 12 Bold, tracking 0.04em, anchor color), question 16/24, text up to 75 characters wide, glossary term title, term text, outlined button "Entender …" with an external icon, opening `/glossario?termo=…` in a new tab (`target=_blank`, `rel=noopener`), hidden text "(abre a Caatinga Interativa em nova aba)". Button hover `#47651b`. Terms: Bioma Caatinga (Território), Fotossíntese (Chuva), Degradação (Uso da terra), Queimadas (Fogo), Estoque de carbono (Estoque), Fluxos de carbono (Fluxo).
- "Fonte dos dados: …" line under the box, Rubik 400 13.

### Charts

- Annual charts: bars (Chuva, Fogo) or two lines (Uso da terra); Y axis with 4 to 6 ticks; X label every 5 years; dashed mean line 1.5 px, dash 5 4, `#001d27`; legend as a list right below.
- Selection: hover, focus or click on a bar selects the year: 2 px `#001d27` outline and a ▼ above. The summary card above the chart updates (year, value, class). Leaving with the mouse returns to the default year (rainiest, most fire, or 2025).
- Keyboard: container `role=group` with an instruction; each bar `role=img`, focused by roving tabindex (only the selected has 0); ← and → move one year; Home and End go to the ends. Each bar's `aria-label` reads "ano: valor, classe". Color is never the only signal.
- Colors: Chuva seco `#b8794a`, normal `#8fa3ab`, chuvoso `#2f6f82`. Fogo `#d9702b`. Uso: the territory `#27725b`, the Caatinga dashed.
- Tables (Estoque, Fogo): header 12/16 Medium `#526f78`, bottom border 1 px `#bfcace`; rows bottom border 1 px `#e6eaeb`; first column a 14 × 14 swatch (radius 3, border `#526f78`) and the label; numbers Bold 14/20, left-aligned. Stock composition bar 22 high, radius 6, one segment per pool in table order. Percentages add up to 100 %; values under 0.1 % read "< 0,1%".

### Map panel

- Column `aria-label` "Mapa do território", width `clamp(320px, 42%, 640px)`, background `#e6eaeb`.
- Controls top-right: zoom in (+), zoom out (−) and fullscreen (`aria-pressed`, label "Mapa em tela cheia" / "Sair da tela cheia"). In fullscreen a "Voltar" button shows; Voltar and Esc leave and return focus to the fullscreen button.
- Legend bottom-left, always open on desktop, content by tab.
- Land use year comparator: two map layers with a vertical divider (hit area 32), round 36 px handle and two year pills, each with a select (1985–2025) and that year's native-vegetation share. Divider `role=slider`, `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow`; drag with pointer capture; ←/→ 5 points (Shift 1), PageDown/PageUp 20, Home 2, End 98; `aria-valuetext` names the years and the position. Starts at 50 %, comparing 1985 with 2025.

### "Baixar" and the A4 sheets

- Trigger: `aria-haspopup=menu`, `aria-expanded`, `aria-controls`. Menu `role=menu`, `aria-label` "O que baixar": "Só esta aba" ("{Aba} · 1 página") and "Todas as abas" ("6 páginas A4 em um único arquivo"). Enter, Space or ↓ opens and focuses the first item; ↑ ↓ cycle; Esc closes and returns focus; Tab closes; a click outside closes.
- A choice opens an overlay (`role=dialog`, `aria-modal`, "Painel em PDF") with the A4 pages and a bar with "Baixar PDF" (the browser's print) and "Fechar". Esc closes and returns focus to "Baixar". Printing outputs only the sheets, one per page. "Todas as abas" builds the six sheets without changing the open tab or the scroll.
- Sheet: 794 × 1123 px (`@page { size: A4; margin: 0 }`). Header band `#e6eaeb` with "CAATIVAR" and "Painel do recorte territorial · {date}". Content 36 px side margin (722 wide), body 913 high with hidden overflow. Tab title: 24 icon + Rubik 600 22 in the tab color, then the question. Same KPI components, numbers do not shrink. Map with "N" arrow top-right and a scale bar bottom-left (100 km for a state, 10 km for a municipality), legend beside it. "Por que importa?" closes the body with a 1 px `#e6eaeb` top border, the Caatinga Interativa text without the button. Footer (1 px top border): "Fonte dos dados: …", the map note, and the link `/territorios?recorte=…&feicao=…&etapa=…` (Território without `etapa`).

### Data rules

- pt-BR numbers: thousands dot, decimal comma (1.082 mm, 6,1%); "mil" and "milhões" in the unit; under 0.1 % reads "< 0,1%".
- Partial territory (Paraíba, 93 %): shows "Fora da Caatinga · não analisada" and says "na parte analisada". Whole territory (Campina Grande, 100 %): no "Fora da Caatinga"; says "no município".
- Series: Chuva and Uso 1985–2025 (41 years); Fogo 1985–2023 (39). Estoque in t and t/ha. Fluxo in t CO₂e.
- Sources: Território "IBGE (limites territoriais e limite do bioma)" (call 4), Chuva CHIRPS v3, Uso MapBiomas coleção 11, Fogo MapBiomas Fogo coleção 3, Estoque Quarto Inventário Nacional (MCTI, 2020), Fluxo Global Forest Watch.

## Non-goals

- Mobile layouts (bottom sheet, bottom tab bar, "Legenda" pill). The handoff's mobile frame `19591:17052` stays for a later round.
- New data pipelines, apart from counting communities from files already on disk.
- English for the story.
