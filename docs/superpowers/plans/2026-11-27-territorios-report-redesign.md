# Territórios Report Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the /territorios report on desktop as the Figma handoff draws it: a content column of KPI cards and interactive charts beside a map panel, six tabs without "Resumo", and a "Baixar" menu that opens A4 sheets.

**Architecture:** The report keeps its state machine (`TerritoriosApp`), its API routes and its MapLibre map. Task 1–3 replace the shell (band, tabs, navigation, glossary drawer, two-column layout, map controls) and remove the summary. Each tab is then rebuilt on shared card and chart components (Tasks 4–10), and Task 11 adds the sheets. Words come from Contentful (`lib/content/territorios.ts`) for prose and from `config/territorios/storyScript.ts` for labels and chart titles, as today.

**Tech Stack:** Next.js 16 (App Router), React 19, strict TypeScript, MapLibre GL, plain CSS files under `app/`, vitest (node environment, `renderToStaticMarkup`).

**Spec:** `docs/superpowers/specs/2026-11-27-territorios-report-redesign-design.md`

## Global Constraints

- Desktop only (1436 px frames). Below 860 px the report must stay readable (one column, nothing overlapping); no design work there.
- Follow the frames; the spec lists what is removed, what is kept although the frames differ, and the plan's calls. Do not reintroduce removed elements.
- Leave the site header, footer and every other page untouched.
- UI strings in Portuguese, verbatim from the frames. Code and comments in English.
- pt-BR number formatting through `formatNumber` / `formatPercent` / `tonnesParts` (`lib/territorios/storyValues.ts`); "< 0,1%" for a percentage under 0.1.
- Colors are the handoff's hex values (spec, "Behavior"). Text under 24 px needs 4.5:1 on `#fefefb`; `tests/config/territoriosPalette.test.ts` holds the palette to its contrast and must be updated, not weakened.
- Every new Contentful field is declared with `defineCopy` and a code default equal to the frame's text. No provisioning, no entry edits: those are the user's call after review.
- Branches stack in this order, one PR each, named in English: `feat/territorios-report-shell` (Tasks 1–3) → `feat/territorios-territory-tab` (4) → `feat/territorios-rain-tab` (5) → `feat/territorios-land-use-tab` (6) → `feat/territorios-year-comparator` (7) → `feat/territorios-fire-tab` (8) → `feat/territorios-stock-tab` (9) → `feat/territorios-flux-tab` (10) → `feat/territorios-download-sheets` (11). The controller creates each branch before dispatching its task. Commit locally; never push, never add attribution trailers.
- Worktree: `/home/ezequias/oca/plataforma-carbono-mvp/.claude/worktrees/territorios-report`. Dev server for rendered checks: `npx next dev --webpack -p 3217` from the worktree (a nested worktree needs `--webpack`); the controller keeps it running.
- Rendered check: `/tmp/claude-1002/-home-ezequias-oca-plataforma-carbono-mvp/317be0de-e76d-4cf8-b5b1-d85add3b2d92/scratchpad/shot.sh 3217 '<query>' <out.png>`, then read the PNG beside the Figma render in `/tmp/claude-1002/-home-ezequias-oca-plataforma-carbono-mvp/317be0de-e76d-4cf8-b5b1-d85add3b2d92/scratchpad/figma/full/` (files named by node id and frame name). Queries: `recorte=estados&feicao=paraiba[&etapa=<tab>]` and `recorte=municipios&feicao=campina-grande[&etapa=<tab>]` (confirm the second id with `GET /api/territorios/territorio`). Texts of each frame, with font family, weight and size: `…/scratchpad/figma/txt_<node>_<name>.txt`.
- Run before each commit: `npx vitest run tests/components/territoriosReport.test.ts tests/lib/territorios*.test.ts tests/config/territorios*.test.ts` plus the task's own tests, `npx tsc --noEmit`, `npm run lint`.

## Review Focus

1. **A territory with no data for a theme** (`no_pixels`, `unavailable`, a failed request, a rain series without the last year): every card, chart and legend renders its "sem dado" or retry state instead of `NaN`, an empty card or a crash. Each tab task adds a test rendering its tab with `status: 'no_pixels'`.
2. **The bioma** (single feature, no Caatinga comparison, no rank, `caatingaSharePct: null`): the cards that compare with the Caatinga show the biome alone, never "Caatinga vs Caatinga". Each tab task adds a test rendering with the bioma type.
3. **A municipality crossing the biome edge** (kept whole, `caatingaSharePct` < 100): the share bar shows the outside part, but the texts must not say "não analisada" for it, since the whole municipality is analyzed. Task 1's `isPartial` returns false for unclipped types; Task 4 tests a 60 % municipality.
4. **Keyboard use of the charts and the comparator**: Tab reaches the chart once, ← → Home End move the selection, and leaving restores the default year. Tasks 5 and 7 test their pure key handlers.
5. **Changing tab or territory mid-load**: a chart's selected year, the comparator's years and an open "Baixar" menu reset with the territory and never show a year from the previous one. Tasks 5, 7 and 11 key their state by territory.

---

## Branch `feat/territorios-report-shell`

### Task 1: Six tabs, band, tab navigation and the territory's names

Removes "Resumo" and everything only it used, and gives the band its eyebrow and subtitle and the tab buttons their new look.

**Files:**
- Modify: `types/territorios.ts` (`StepId`), `config/territorios/story.ts` (`STEPS`, `STEP_LABELS`, `StoryTheme`), `config/territorios/palette.ts` (`STEP_COLORS`), `config/territorios/icons.ts` (`STEP_ICONS`), `config/territorios/storyScript.ts` (`UI`, grammar tables, `storyScript()`), `lib/territorios/storyTabs.ts`, `lib/territorios/storyText.ts`, `components/territorios/{TerritoriosApp,ReportBand,ReportTabs,PanelNav,ThemeStep,StepContent,ReportActions}.tsx`, `app/territorios-relatorio.css`, `tests/components/territoriosReport.test.ts`, `tests/lib/territoriosStoryTabs.test.ts`, `tests/lib/territoriosStoryText.test.ts`, `tests/config/territoriosPalette.test.ts`, `tests/config/territoriosIcons.test.ts`
- Create: `lib/territorios/territoryNames.ts`, `tests/lib/territoriosNames.test.ts`
- Delete: `components/territorios/StorySummary.tsx`, `app/territorios-resumo.css`, `public/images/territorios/icones/resumo.svg` (if nothing else uses it)

**Interfaces:**
- Produces:
  - `type StepId = 'territorio' | ThemeId` and `STEPS: StepId[] = ['territorio', 'chuva', 'uso', 'fogo', 'estoque', 'fluxo']`.
  - `STEP_COLORS: Record<StepId, string>` = territorio `#587c22`, chuva `#2f6f82`, uso `#8c6239`, fogo `#c2561f`, estoque `#27725b`, fluxo `#4a5d8f`.
  - `GLOSSARY_SLUGS: Record<StepId, string | null>` in `config/territorios/story.ts` = territorio `null`, chuva `'fotossintese'`, uso `'degradacao'`, fogo `null`, estoque `'estoque-de-carbono'`, fluxo `'fluxos-de-carbono'` (replaces `StoryTheme.glossarySlug`).
  - `lib/territorios/territoryNames.ts`:
    ```ts
    export interface TerritoryNames {
      name:  string  // "Paraíba", "Campina Grande" (displayName, no state)
      title: string  // "Paraíba", "Campina Grande (PB)" (TERRITORY_SCRIPT.title)
      the:   string  // "a Paraíba", "o Ceará", "Pernambuco", "Campina Grande"
      of:    string  // "da Paraíba", "do Ceará", "de Pernambuco", "de Campina Grande"
    }
    export function territoryNames(territory: TerritoryPayload, type: TerritoryType): TerritoryNames
    /** A clipped type with part of it outside the biome; never true for a municipality (kept whole) or the bioma. */
    export function isPartial(territory: TerritoryPayload, type: TerritoryType): boolean
    /** "na parte analisada" when partial, else "no município", "no estado", "na terra indígena", "no território quilombola", "no assentamento", "no bioma". */
    export function scopePhrase(territory: TerritoryPayload, type: TerritoryType): string
    /** The band's subtitle (spec, "Band, tabs, navigation"). */
    export function bandSubtitle(territory: TerritoryPayload, type: TerritoryType): string
    ```
    For the bioma, `name`/`title` "Caatinga", `the` "a Caatinga", `of` "da Caatinga".
  - `storyScript()` returns `question(step: StepId, names: TerritoryNames): string` (fills `{territorio}` with `names.the` and `{doTerritorio}` with `names.of`; Task 2 adds those placeholders) in place of the static `questions` map, and no `about`.
  - `PanelNav` props unchanged (`back`, `next`); it renders visually hidden "Anterior: " / "Próxima: " before the labels.
  - `ReportBand` gains `eyebrow?: string` and `subtitle?: string`.

- [ ] **Step 1: Write the failing tests**

`tests/lib/territoriosNames.test.ts` (build payloads as `tests/components/territoriosReport.test.ts` does):
```ts
it('names a state with its article', () => {
  expect(territoryNames(paraiba, estado)).toEqual({ name: 'Paraíba', title: 'Paraíba', the: 'a Paraíba', of: 'da Paraíba' })
  expect(territoryNames(pernambuco, estado).of).toBe('de Pernambuco')
  expect(territoryNames(ceara, estado).the).toBe('o Ceará')
})
it('names a municipality without an article and titles it with its state', () => {
  expect(territoryNames(campinaGrande, municipio)).toEqual({ name: 'Campina Grande', title: 'Campina Grande (PB)', the: 'Campina Grande', of: 'de Campina Grande' })
})
it('tells a partial territory from a whole one', () => {
  expect(isPartial({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe(true)
  expect(scopePhrase({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe('na parte analisada')
  expect(isPartial({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe(false)
  expect(scopePhrase({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe('no município')
  expect(isPartial({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe(false) // kept whole
})
it('subtitles the band', () => {
  expect(bandSubtitle({ ...paraiba, caatingaSharePct: 93 }, estado)).toBe('Recorte paraibano dentro da Caatinga')
  expect(bandSubtitle({ ...campinaGrande, caatingaSharePct: 100 }, municipio)).toBe('Município da Paraíba, inteiro dentro da Caatinga')
  expect(bandSubtitle({ ...campinaGrande, caatingaSharePct: 60 }, municipio)).toBe('Município da Paraíba, 60% dentro da Caatinga')
  expect(bandSubtitle(bioma, biomaType)).toBe('A Caatinga inteira, em nove estados.')
})
```
In `tests/components/territoriosReport.test.ts`: `ReportTabs` lists exactly Localização, Território, Chuva, Uso da terra, Fogo, Estoque, Fluxo; the nav's `aria-label` is "Etapas do recorte"; `PanelNav` markup contains `<span class="territorios-sr">Anterior: </span>` before the previous label; `ReportBand` renders the eyebrow and subtitle. Drop the `StorySummary` and "Resumo" cases. In `tests/lib/territoriosStoryTabs.test.ts`: `stepFromQuery('resumo')` is `'territorio'`, `nextStep('fluxo')` is `null`, `wantedThemes('fluxo')` is `['fluxo']`; drop the `readyToPrint` / `stalePrintRequest` cases.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/lib/territoriosNames.test.ts tests/components/territoriosReport.test.ts tests/lib/territoriosStoryTabs.test.ts`
Expected: FAIL (module `territoryNames` missing, "Resumo" still listed).

- [ ] **Step 3: Implement**

Grammar tables beside `STATE_LOCATIVE` in `storyScript.ts`, keyed by UF: article (`a` BA, PB; `o` CE, MA, PI, RN; none AL, MG, PE, SE) and demonym (alagoano, baiano, cearense, maranhense, mineiro, paraibano, pernambucano, piauiense, potiguar, sergipano). An estado payload has no `context`: map its `featureName` (through `displayName`) to its UF with a name table. The unit in `bandSubtitle` is `type.unitLabel` in sentence case ("Terra indígena"), "inteira" for `FEMININE_TYPES`; the percentage through `formatPercent`. Remove the summary path from `TerritoriosApp` (`printKey`, `printedKey`, `printRun`, the `beforeprint` listener, `StorySummary`, `mapSeen`'s summary case); until Task 11, "Baixar" calls `window.print()`. Tab title in `ThemeStep`: `<h3>` with the step icon and `STEP_LABELS[step]` (Rubik 600 24, tab color), the question below it in a `<p>` (Rubik 500 16). Band: eyebrow `UI.eyebrow = 'Território'` and `bandSubtitle` on the report screen only. Tabs and navigation buttons styled per the spec ("Band, tabs, navigation"); the navigation keeps today's placement for now (Task 3 makes it sticky in the column).

- [ ] **Step 4: Run the tests and see them pass**

Run: the Global Constraints test command, `npx tsc --noEmit`, `npm run lint`.
Expected: all pass.

- [ ] **Step 5: Rendered check**

Shoot Paraíba Território and Campina Grande Chuva; compare the band, tabs and navigation buttons with `19591-12020_Para_ba_Territ_rio.png` and `19591-13013_Campina_Grande_Chuva.png`.

- [ ] **Step 6: Commit**

```bash
git add -A types config lib components app tests public
git commit -m "feat: drop the Territórios summary and restyle the band, tabs and tab buttons"
```
(Check `git status` first: stage only the files above, never the `node_modules` hardlink tree or `.env.local`.)

### Task 2: Caatinga Interativa box, data source line and the new copy

**Files:**
- Modify: `lib/content/territorios.ts`, `config/territorios/storyScript.ts`, `components/territorios/StepContent.tsx`, `app/territorios-relatorio.css`, `tests/lib/territoriosCopy.test.ts`, `tests/components/territoriosReport.test.ts`
- Create: `components/territorios/CaatingaInterativa.tsx`
- Delete: `components/territorios/WhyBox.tsx`

**Interfaces:**
- Consumes: `GLOSSARY_SLUGS`, `TerritoryNames`, `question()` (Task 1).
- Produces:
  - New fields on every tab's copy type (`territoriosTerritorio`, `…Chuva`, `…Uso`, `…Fogo`, `…Estoque`, `…Fluxo`): `termoTitulo` (line, "Interativa · Termo"), `termoTexto` (line, "Interativa · Texto do termo"), `termoBotao` (line, "Interativa · Botão"). `territoriosTerritorio` also gets `porqueTitulo`, `porqueTexto` (paragraph, placeholders `doTerritorio`), `porqueTermo`, `fonte`.
  - `script.drawer: Record<StepId, { title: string; text: LinkedText; termTitle: string; termText: string; button: string; source: string }>`; `LinkedText` filled with `{doTerritorio}` at render time by `drawerText(step, names)`.
  - `CaatingaInterativa({ step, names }: { step: StepId; names: TerritoryNames })`, rendering the spec's box and, after it, `<p class="territorios-fonte">Fonte dos dados: {source}</p>`.

Defaults (frames' text, verbatim):

| Tab | pergunta | porqueTitulo | porqueTexto | termoTitulo | termoTexto | termoBotao | fonte |
|---|---|---|---|---|---|---|---|
| territorio | Onde fica e qual é o tamanho? | Por que o recorte importa? | Os dados de carbono desta plataforma são calculados para o bioma Caatinga. Saber quanto {doTerritorio} está dentro dele mostra a que parte do mapa as próximas abas se referem. | Bioma Caatinga | Veja o que define o bioma e onde ele está. | Entender o bioma Caatinga | IBGE (limites territoriais e limite do bioma) |
| chuva | {anoFinal} foi um ano seco ou chuvoso aqui? | (unchanged) | Na Caatinga, a chuva é um dos principais fatores que regulam a {termo}. | Fotossíntese | Entenda como a chuva ajuda a planta a tirar carbono do ar. | Entender a fotossíntese | (unchanged) |
| uso | (unchanged) | (unchanged) | (unchanged) | Degradação | Entenda como a perda da vegetação nativa reduz o carbono guardado. | Entender a degradação | (unchanged) |
| fogo | Como o fogo afetou {territorio} ao longo do tempo? | (unchanged) | (unchanged) | Queimadas | Entenda como o fogo muda a vegetação e libera o carbono guardado. | Entender as queimadas | (unchanged) |
| estoque | Quanto carbono haveria na vegetação e no solo se a área mantivesse sua cobertura natural? | (unchanged) | (unchanged) | Estoque de carbono | Veja o que é o estoque de carbono e onde ele fica guardado. | Entender o estoque de carbono | (unchanged) |
| fluxo | (unchanged) | (unchanged) | A vegetação tira CO₂ do ar ao crescer e o devolve quando é desmatada, queimada ou degradada. Essas trocas são os {termo} {doTerritorio}. | Fluxos de carbono | Entenda como o carbono circula entre a vegetação, o solo e a atmosfera. | Entender os fluxos de carbono | (unchanged) |

`porqueTermo` keeps its meaning (the word filling `{termo}`) but renders as plain text: the button carries the link. Declare the placeholders `{ territorio: 'nome do território com artigo, como "a Paraíba"' }` and `{ doTerritorio: 'nome do território com "de", como "da Paraíba"' }` on the fields that use them.

- [ ] **Step 1: Write the failing tests**

In `tests/components/territoriosReport.test.ts`, render `ThemeStep` for chuva with a ready response and assert: the markup contains "Caatinga Interativa", "Por que a chuva é relevante na absorção de carbono?", "Na Caatinga, a chuva é um dos principais fatores que regulam a fotossíntese.", "Fotossíntese", a link `href="/glossario?termo=fotossintese"` with `target="_blank"` and `rel="noopener"` whose text is "Entender a fotossíntese" followed by `<span class="territorios-sr">(abre a Caatinga Interativa em nova aba)</span>`, and "Fonte dos dados: CHIRPS v3 (Funk et al., 2026)". Render the território step for Paraíba and assert "Saber quanto da Paraíba está dentro dele" and `href="/glossario"` (no term). Render fluxo for Campina Grande and assert "Essas trocas são os fluxos de carbono de Campina Grande." In `tests/lib/territoriosCopy.test.ts`, assert every tab type declares `termoTitulo`, `termoTexto` and `termoBotao`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/components/territoriosReport.test.ts tests/lib/territoriosCopy.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement** the fields, `script.drawer`, `CaatingaInterativa` (leaf icon `UI_ICONS.leaf`, external icon `UI_ICONS.externalLink`) and its CSS per the spec; `StepContent` renders it for every step, the território one included.

- [ ] **Step 4: Run the tests and see them pass** (Global Constraints command, tsc, lint).

- [ ] **Step 5: Rendered check** against `19591-12020_Para_ba_Territ_rio.png` and `19591-12116_Para_ba_Chuva.png`: the grey box, its button and the source line.

- [ ] **Step 6: Commit** — `git commit -m "feat: replace "Por que importa?" with the Caatinga Interativa box and a source line"`

### Task 3: Two-column layout and the map panel

**Files:**
- Modify: `components/territorios/TerritoriosApp.tsx` (markup of the report row), `components/territorios/StoryMap.tsx` (controls, legend, fullscreen), `lib/territorios/mapStyle.ts` (`Legend`), `config/territorios/storyScript.ts` (`UI`), `config/territorios/icons.ts`, `app/territorios-relatorio.css`, `app/territorios-mapa.css`, `tests/components/territoriosReport.test.ts`, `tests/lib/territoriosMapStyle.test.ts`
- Create: `public/images/territorios/icones/tela-cheia.svg`, `public/images/territorios/icones/sair-tela-cheia.svg` (Material Symbols "fullscreen" / "fullscreen_exit", Apache 2.0, filled `#001d27`; note them in the `icons.ts` header comment)

**Interfaces:**
- Produces:
  - Report row markup: `<div class="territorios-relatorio">` holding `<div class="territorios-relatorio-conteudo">` (the tab and the sticky `PanelNav`) and `<aside class="territorios-relatorio-mapa" aria-label="Mapa do território">` (the map).
  - `MapLegend` moves out of `StoryMap.tsx` into `components/territorios/MapLegend.tsx` (so it renders in tests without MapLibre): `MapLegend({ legend, marker }: { legend: Legend; marker?: { value: number; label: string } | null })`. On a ramp legend the marker is a 2 px `#001d27` tick at `(value − min) / (max − min)` of the ramp's width, clamped to 0–100 %, with `label` below the ramp ("Traço: 606 mm, média de 2025 na parte analisada"). `Legend`'s ramp variant carries numeric `minValue` / `maxValue` beside its formatted `min` / `max`.
  - `StoryMapProps` gains `legendMarker?: { value: number; label: string } | null`, passed to `MapLegend`. Tasks 5 and 9 set it.
  - `PanelNav` loses its `wide` prop.

- [ ] **Step 1: Write the failing tests**

`tests/components/territoriosReport.test.ts`: `MapLegend` with the chuva ramp (200–1.400) and `marker: { value: 800, label: 'Traço: 800 mm, média de 2025 no município' }` renders the label and a tick with `left:50%`; without a marker, no tick. `PanelNav` markup has the class `territorios-painel-nav` and not `territorios-painel-nav--largo`. Fullscreen and stickiness are checked rendered (Step 5).

- [ ] **Step 2: Run** `npx vitest run tests/components/territoriosReport.test.ts` — Expected: FAIL (`MapLegend` module missing).

- [ ] **Step 3: Implement**

Layout per the spec's call 1: `.territorios-relatorio { display: grid; grid-template-columns: minmax(0, 1fr) clamp(320px, 42%, 640px) }`, the content column padded with `clamp(16px, 5.6vw, 80px)` and its content at most 754 wide, the map column `position: sticky; top: 0; height: 100vh; background: #e6eaeb` reaching the footer, the navigation `position: sticky; bottom: 0` in the content column with a `#e6eaeb` top border and the page background. Changing tab scrolls the window so the report row's top is at the viewport top, then focuses the tab title (existing `openTab` / `scrollToSection`). Below 860 px: one column, map above (34 % of the viewport height, between 190 and 300 px), nothing sticky.

Map: MapLibre's `NavigationControl` restyled as the frame's 32 px white squares (gap 4, top 12, right 12), plus a third button below them: `aria-pressed={fullscreen}`, `aria-label` "Mapa em tela cheia" / "Sair da tela cheia". Fullscreen = the panel `position: fixed; inset: 0; z-index: 50`, a "Voltar" button top-left, Esc leaves; leaving returns focus to the fullscreen button; call `map.resize()` after each change. Legend: bottom-left (12 px), always open and without its toggle above 860 px; white card, radius 6, 1 px `#d1cec8` border, Rubik 13. Remove the land use year buttons over the map (`yearSwitch`) and from `ThemeStep` ("Explore no mapa"); the map shows 2025 for land use until Task 7.

- [ ] **Step 4: Run the tests and see them pass** (Global Constraints command, tsc, lint).

- [ ] **Step 5: Rendered check** against `19591-12020_Para_ba_Territ_rio.png` and `19591-12689_Para_ba_Estoque.png` at 1436 × 1700: the map panel flush right from the tabs to the footer, the controls, the legend at bottom-left, the navigation stuck to the bottom of the viewport while the column scrolls (shoot at height 900 too). Toggle fullscreen in a CDP or extension session if available; otherwise state that it was checked by code only.

- [ ] **Step 6: Commit** — `git commit -m "feat: lay the Territórios report out as a content column beside a full-height map panel"`

---

## Branch `feat/territorios-territory-tab`

### Task 4: KPI card components, community counts and the Território tab

**Files:**
- Create: `components/territorios/kpi/KpiCard.tsx`, `components/territorios/kpi/CountCard.tsx`, `components/territorios/kpi/StatTile.tsx`, `components/territorios/kpi/ShareBar.tsx`, `components/territorios/kpi/ClassTag.tsx`, `app/territorios-kpi.css` (imported by `KpiCard.tsx`), `lib/territorios/spoken.ts`, `lib/territorios/communities.ts`, `tests/lib/territoriosCommunities.test.ts`, `tests/components/territoriosKpi.test.ts`, icons `public/images/territorios/icones/{indigenas,quilombolas,assentamentos}.svg` (export them from the frame's `ico:t-ind`, `ico:t-quil`, `ico:t-ass` instances over REST: `/v1/images/xa66pLY45tAeoT16RJbrMV?ids=<id>&format=svg`)
- Modify: `types/territorios.ts` (`Communities`, `TerritoryPayload.communities`), `lib/territorios/themeService.ts` (`getTerritory`), `components/territorios/StepContent.tsx` (território body), `lib/territorios/storyText.ts` (`territoryIndicators`), `config/territorios/storyScript.ts`, `tests/lib/territoriosThemeService.test.ts`, `tests/components/territoriosReport.test.ts`, `config/territorios/precomputed.json` consumers if any type check fails

**Interfaces:**
- Consumes: `TerritoryNames`, `isPartial`, `scopePhrase` (Task 1); `STEP_COLORS` (Task 1).
- Produces (later tabs reuse these):
  ```ts
  export interface KpiCardProps {
    size:     'large' | 'medium'
    label:    string           // uppercase by CSS
    value:    string           // formatted pt-BR
    unit?:    string           // beside the number: "%", "km²", "mm", "milhões", "t/ha"
    caption?: string
    color:    string           // number color
    tag?:     ReactNode        // top-right, a ClassTag
  }
  export interface ClassTagProps { kind: 'seco' | 'normal' | 'chuvoso' | 'removal' | 'emission'; label: string }
  export interface CountCardProps { kind: 'indigenous' | 'quilombola' | 'settlement'; count: number; scope: string }
  export interface StatTileProps { value: string; text: string }
  export interface ShareBarProps { insidePct: number; color: string; partial: boolean }
  // bar + "93% Dentro da Caatinga · analisada" / "7% Fora da Caatinga · não analisada" when partial;
  // a whole-analysed territory (a municipality crossing the edge) reads "Dentro da Caatinga" / "Fora da Caatinga"
  // lib/territorios/spoken.ts
  export function spokenValue(value: string, unit?: string): string  // "93", "%" → "93 por cento"; "52.361", "km²" → "52.361 quilômetros quadrados"
  // types/territorios.ts
  export interface Communities { indigenous: number; quilombola: number; settlement: number }
  // TerritoryPayload: communities: Communities | null
  // lib/territorios/communities.ts (server-only)
  export function countCommunities(geometry: PolygonalGeometry): Communities
  ```
  `KpiCard` puts `aria-label={spokenValue(value, unit)}` on the number and hides the visual number and unit from assistive tech. Units for `spokenValue`: `%` "por cento", `km²` "quilômetros quadrados", `mm` "milímetros", `t/ha` "toneladas por hectare", `mil` "mil", `milhões` "milhões"; any other unit is read as written.

- [ ] **Step 1: Write the failing tests**

`tests/lib/territoriosCommunities.test.ts`: with two tiny square GeoJSON fixtures injected through a test seam (`countCommunitiesIn(geometry, { indigenous: [...], quilombola: [...], settlement: [...] })`, exported for tests), a territory square containing the interior points of 2 of 3 settlements and 0 of 1 indigenous land counts `{ indigenous: 0, quilombola: …, settlement: 2 }`. `tests/lib/territoriosThemeService.test.ts`: `getTerritory('estados', 'paraiba').communities` has three non-negative integers; `getTerritory('terras_indigenas', <any id>).communities` is `null`. `tests/components/territoriosKpi.test.ts`: `CountCard` with 0 renders "0" with class `territorios-kpi--zero` and "terras indígenas no município"; with 1 quilombola renders "território quilombola no município"; `KpiCard` renders `aria-label="93 por cento"`. In the report test, render the território step for Paraíba (93 %) and assert, in order: "Dentro da Caatinga", "93", "da Paraíba está na Caatinga", "Área analisada", "52.361", "km²", "É a parte da Paraíba que está dentro da Caatinga. Só ela entra na análise das próximas abas.", "93%", "Dentro da Caatinga · analisada", "7%", "Fora da Caatinga · não analisada", "6,1%", "do bioma Caatinga fica na Paraíba", "5º", "maior entre os 9 estados com área na Caatinga", "terras indígenas na área analisada". For Campina Grande (100 %): "É o município inteiro. Tudo entra na análise das próximas abas.", "100%", "Dentro da Caatinga · analisada", no "Fora da Caatinga", the rank tile ("446º", "maior entre os 1.095 municípios" with the payload's rank), no "do bioma Caatinga fica" tile. For a municipality at 60 %: "40%", "Fora da Caatinga" and never "não analisada". For the bioma: no share bar, no rank, counters with "no bioma".

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement**

Counting: an interior point (`interiorPoint` from `lib/territorios/interiorPoint.ts`) per feature of `terras_indigenas`, `quilombolas` and `assentamentos` (through `listFeicoes` / `getFeicao`), computed once per recorte and cached in module scope, then `containsPoint` (`lib/territorios/geometry.ts`) against the territory. `getTerritory` sets `communities` for the bioma, estado and município types, `null` for the other three (spec, call 5). Território body per frames `19591:12020` / `19591:12927`: two large cards (inside share, area analysed), the share bar when `caatingaSharePct` is below 100 and not null, the tiles (share of the biome, only for clipped types as `territoryIndicators` does today; rank), the three count cards. Captions use `TerritoryNames` and `scopePhrase` ("na área analisada" for a partial territory, per the frame, else `scopePhrase`). Wording for the rank of states: "maior entre os 9 estados com área na Caatinga"; other types keep `TERRITORY_SCRIPT.rankText`.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12020_Para_ba_Territ_rio.png` and `19591-12927_Campina_Grande_Territ_rio.png`.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Território tab on KPI cards, with the communities inside the territory"`

---

## Branch `feat/territorios-rain-tab`

### Task 5: Interactive annual bar chart and the Chuva tab

**Files:**
- Create: `components/territorios/charts/YearBarChart.tsx`, `components/territorios/charts/YearSummary.tsx`, `lib/territorios/chartScale.ts`, `tests/lib/territoriosChartScale.test.ts`
- Modify: `components/territorios/StepChart.tsx` (chuva case), `components/territorios/StepContent.tsx`, `lib/territorios/storyText.ts` (chuva answer), `lib/territorios/storyValues.ts` (`rainRank`), `config/territorios/palette.ts` (`RAIN_COLORS` to the handoff's `#b8794a` / `#8fa3ab` / `#2f6f82`), `config/territorios/storyScript.ts` (`CHART_SCRIPT.chuva`), `components/territorios/TerritoriosApp.tsx` (legend marker), `lib/territorios/mapStyle.ts`, `app/territorios-graficos.css`, `tests/lib/territoriosStoryValues.test.ts`, `tests/components/territoriosCharts.test.ts`, `tests/config/territoriosPalette.test.ts`
- Delete: `components/territorios/charts/YearStrip.tsx` once nothing imports it

**Interfaces:**
- Consumes: `KpiCard`, `ClassTag` (Task 4); `legendMarker` (Task 3).
- Produces (Task 8 reuses):
  ```ts
  // lib/territorios/chartScale.ts
  export function niceTicks(max: number): number[]   // 0 first, at most 6 ticks, step from {1, 2, 2.5, 3, 5} × 10^n, last ≥ max
  export function moveSelection(key: string, index: number, count: number): number | null // ArrowLeft/Right ±1 clamped, Home 0, End count-1, else null
  // components/territorios/charts/YearBarChart.tsx
  export interface YearBar { year: number; value: number | null; color: string; ariaLabel: string }
  export interface YearBarChartProps {
    bars:        YearBar[]
    selected:    number                 // year
    onSelect:    (year: number) => void // hover, focus, click, keys
    onLeave:     () => void             // mouse leaves: the parent restores its default year
    ticks:       number[]
    formatTick:  (n: number) => string
    mean?:       number                 // dashed line value
    instruction: string                 // aria-describedby text of the role=group
  }
  // components/territorios/charts/YearSummary.tsx
  export interface YearSummaryProps { year: number; tag?: ReactNode; value: string; text: string; note?: string }
  // lib/territorios/storyValues.ts
  export function rainRank(data: RainChartData, year: number): { position: number; total: number; end: 'seco' | 'chuvoso' } | null
  ```
  `rainRank` counts from the dry end when the year's value is at or below the median of the measured years, else from the rainy end; ties share the better place; `total` is the number of years with a value.

- [ ] **Step 1: Write the failing tests**

```ts
// The smallest step of {1, 2, 2.5, 3, 5} × 10^n that covers max in at most 6 ticks from 0.
expect(niceTicks(1082)).toEqual([0, 250, 500, 750, 1000, 1250])   // Campina Grande's rain axis
expect(niceTicks(1618)).toEqual([0, 500, 1000, 1500, 2000])
expect(niceTicks(1.32)).toEqual([0, 0.3, 0.6, 0.9, 1.2, 1.5])     // Paraíba's fire axis
expect(moveSelection('ArrowRight', 40, 41)).toBe(40)
expect(moveSelection('Home', 12, 41)).toBe(0)
expect(moveSelection('a', 12, 41)).toBeNull()
expect(rainRank(chart(…606 mm in 2025, 8 drier years…), 2025)).toEqual({ position: 9, total: 41, end: 'seco' })
```
Report test, Paraíba chuva (build the series so 2025 is 606 mm, mean 787, Caatinga 767, terciles 662/869): "Paraíba em 2025", tag "Ano seco", "606", "mm", "de chuva em 2025, 23% abaixo da média histórica da Paraíba", "Média histórica", "787", "chuva média por ano da Paraíba dentro da Caatinga, de 1985 a 2025", "Média histórica da Caatinga", "767", "a média daqui é próxima à do bioma", "Posição de 2025", "9º", "mais seco entre os 41 anos medidos", "Como esse ano é classificado?", "Cada ano é comparado com os outros anos da Paraíba: os 14 mais secos são classificados como secos, os 13 do meio como normais e os 14 mais chuvosos como chuvosos.", "Como foi a chuva ano a ano?", "Cada barra é um ano, de 1985 a 2025.", "Ano mais chuvoso", "Média histórica da Paraíba na Caatinga: 787 mm", "14 anos foram secos". Campina Grande: "a média daqui é menor que a do bioma", "Média histórica de Campina Grande na Caatinga: 625 mm", "de chuva em 2025, 28% abaixo da média histórica de Campina Grande". A `no_pixels` response renders the "sem dado" answer and no chart. The bioma renders no "Média histórica da Caatinga" card.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per frames `19591:12116` / `19591:13013` and the spec's "Charts". The default year is the rainiest (`ANO MAIS CHUVOSO`); the summary card reads "{year} {tag} {mm} mm {n}% acima|abaixo da média histórica {de X}" and the note "Ano mais chuvoso" only while the default year is selected. Selection state lives in the chuva step, keyed by territory. Bars: 2 px `#001d27` outline and ▼ on the selected one; `role=img` with `aria-label` "1985: 1.618 mm, chuvoso"; roving tabindex. The year class bar is today's `RainClassBar` restyled to the frame (three equal segments, the year's marker below "Paraíba: 606 mm"). Medium-card caption by `readingOf`: "a média daqui é próxima à do bioma" / "maior que a do bioma" / "menor que a do bioma". Map legend marker: `{ value: <2025 mm>, label: "Traço: 606 mm, média de 2025 {scopePhrase}" }`.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12116_Para_ba_Chuva.png` and `19591-13013_Campina_Grande_Chuva.png`; hover a bar in a CDP or extension session if available.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Chuva tab with KPI cards and a year-by-year bar chart"`

---

## Branch `feat/territorios-land-use-tab`

### Task 6: Uso da terra tab with an interactive line chart

**Files:**
- Create: `components/territorios/charts/YearLineChart.tsx`
- Modify: `components/territorios/StepChart.tsx` (uso case), `components/territorios/StepContent.tsx`, `lib/territorios/storyText.ts`, `config/territorios/storyScript.ts`, `config/territorios/palette.ts` (`LAND_USE_COLORS.nativa` stays; the chart's territory line `#27725b`), `app/territorios-graficos.css`, `tests/components/territoriosCharts.test.ts`, `tests/components/territoriosReport.test.ts`
- Delete: `components/territorios/charts/YearLines.tsx` once unused

**Interfaces:**
- Consumes: `KpiCard` (Task 4); `niceTicks`, `moveSelection`, `YearSummary` (Task 5).
- Produces: `YearLineChart` with `YearBarChart`'s selection props (`selected`, `onSelect`, `onLeave`, `instruction`) and `lines: { label: string; color: string; dashed?: boolean; points: { year: number; value: number | null }[] }[]`, Y axis fixed at 0–100 % with ticks 0, 25, 50, 75, 100; a vertical `#001d27` rule at the selected year with a dot per line.

- [ ] **Step 1: Write the failing tests** — Paraíba uso: "Paraíba em 2025", "57", "%", "da Paraíba com vegetação nativa", "Caatinga em 2025", "63", "do bioma com vegetação nativa", "Quanto a vegetação nativa mudou?", "Parte da Paraíba com vegetação nativa em cada ano, de 1985 a 2025.", summary "2025 57% Paraíba 63% Caatinga", note "No mapa", legend "Paraíba: de 69% para 57%", "Caatinga: de 74% para 63%". The territory's card number is `#27725b` and the Caatinga's `#587c22`, as drawn. Without the yearly series (it is optional, `series.here: null`) the cards render and the chart does not. The bioma renders one card and one line.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per frames `19591:12316` / `19591:13217`. Default year 2025; "No mapa" shows while the selected year is the one the map draws (2025 here; Task 7 makes it the comparator's right year).

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12316_Para_ba_Uso_da_terra.png` and `19591-13217_Campina_Grande_Uso_da_terra.png`.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Uso da terra tab with KPI cards and a year-by-year line chart"`

---

## Branch `feat/territorios-year-comparator`

### Task 7: Land use year comparator on the map

**Files:**
- Create: `components/territorios/YearComparator.tsx`, `lib/territorios/comparator.ts`, `tests/lib/territoriosComparator.test.ts`
- Modify: `components/territorios/StoryMap.tsx`, `components/territorios/TerritoriosApp.tsx` (comparator years, keyed by territory), `config/territorios/story.ts` (`LAND_USE_YEARS` → `LAND_USE_FIRST_YEAR = 1985`, `LAND_USE_LAST_YEAR = 2025` plus a derived list), `lib/territorios/storyTiles.ts` (every land use year 1985–2025), `lib/territorios/mapStyle.ts`, `app/territorios-mapa.css`, `tests/lib/storyTiles.test.ts`

**Interfaces:**
- Consumes: the uso theme's yearly series (`LandUseChart.series.here`) for each pill's share.
- Produces:
  ```ts
  // lib/territorios/comparator.ts
  export function comparatorKey(key: string, shift: boolean, value: number): number | null
  // ArrowLeft/ArrowRight ∓/± 5 (Shift: 1), PageDown/PageUp ∓/± 20, Home 2, End 98; clamped to 2..98; else null
  export function comparatorValueText(left: number, right: number, position: number): string
  // "1985 à esquerda e 2025 à direita; divisor em 50%"
  // StoryMap: comparator?: { left: number; right: number; onChange: (side: 'left' | 'right', year: number) => void; shares: Record<number, number | null> }
  ```

- [ ] **Step 1: Write the failing tests** — `comparatorKey('ArrowRight', false, 50)` 55, `('ArrowRight', true, 50)` 51, `('PageDown', false, 10)` 2, `('End', false, 50)` 98, `('x', false, 50)` null; `comparatorValueText(1985, 2025, 50)` as above; `isStoryTileRequest` accepts land use 1990 and refuses 1984 and 2026.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per the spec's "Land use year comparator". Approach: a second MapLibre instance in a container over the first, clipped with `clip-path: inset(0 0 0 <position>%)`, cameras synced both ways on `move` (guard the echo), the left map at the left year and the right map at the right year. Divider: `role=slider`, 32 px hit area, 36 px round handle, pointer capture on drag. Year pills at the top corners with a `<select>` (1985–2025) and "{share}% vegetação nativa". The comparator shows on the uso tab only, starts at 50 % with 1985 | 2025, and resets with the territory.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** of Paraíba uso: two years either side of the handle; the tiles answer 200 for 1990 (check the dev server log).

- [ ] **Step 6: Commit** — `git commit -m "feat: compare two land use years on the Territórios map"`

---

## Branch `feat/territorios-fire-tab`

### Task 8: Fogo tab

**Files:**
- Create: `components/territorios/charts/RecurrenceTable.tsx`
- Modify: `components/territorios/StepChart.tsx` (fogo case), `components/territorios/StepContent.tsx`, `lib/territorios/storyText.ts`, `config/territorios/storyScript.ts`, `config/territorios/palette.ts` (bars `#d9702b`; recurrence swatches from the frame), `components/territorios/charts/LevelsBar.tsx`, `app/territorios-graficos.css`, tests as in Task 5
- Delete: `components/territorios/charts/YearBars.tsx` once unused

**Interfaces:**
- Consumes: `KpiCard` (4); `YearBarChart`, `YearSummary`, `niceTicks`, `moveSelection` (5).
- Produces: `RecurrenceTable({ rows: { label: string; color: string; here: number; reference: number | null }[]; hereLabel: string })`, reused by Task 9's composition table styles (`territorios-tabela`).

- [ ] **Step 1: Write the failing tests** — Paraíba: "Paraíba", "9,5", "%", "da área queimou ao menos uma vez entre 1985 e 2023", "Caatinga", "12", "da área queimou ao menos uma vez no mesmo período", "Quanto da Paraíba queimou ao longo do tempo?", "Cada barra é um ano, de 1985 a 2023. É a parte da área que queimou naquele ano.", summary "2003 1,3% da área queimou, acima da média anual da Caatinga" with note "Ano com mais fogo", legend "Área queimada no ano", "Média anual da Caatinga: 0,6%", "Quantas vezes o fogo atingiu a Paraíba?", "Parte da área por número de anos com fogo, de 1985 a 2023.", table rows "Nunca queimou 91% 88%", "1 vez 6,5% 7,4%", "2 a 4 vezes 2,8% 4,1%", "5 vezes ou mais 0,2% 0,6%". Campina Grande: "igual à média anual da Caatinga" for a year within 10 % of the mean (`readingOf` 'perto' → "igual à"), "< 0,1%" for a share under 0.1. Nothing burned: the "Nenhuma área queimada…" answer, no chart.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per frames `19591:12454` / `19591:13358`: two recurrence bars (territory, Caatinga) labeled on the left, then the table. Default year: the peak year.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12454_Para_ba_Fogo.png` and `19591-13358_Campina_Grande_Fogo.png`.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Fogo tab with KPI cards, a yearly chart and the recurrence table"`

---

## Branch `feat/territorios-stock-tab`

### Task 9: Estoque tab

**Files:**
- Create: `components/territorios/charts/CompositionBar.tsx`
- Modify: `components/territorios/StepChart.tsx` (estoque case), `components/territorios/StepContent.tsx`, `lib/territorios/storyText.ts`, `lib/territorios/storyValues.ts` (`stockComposition`), `config/territorios/storyScript.ts`, `config/territorios/palette.ts` (pool colors from the frame), `components/territorios/TerritoriosApp.tsx` (legend marker), `app/territorios-graficos.css`, tests
- Delete: `components/territorios/charts/PairBars.tsx` once unused

**Interfaces:**
- Consumes: `KpiCard` (4), `legendMarker` (3), table styles (8).
- Produces: `stockComposition(report: StockReport): { key: string; label: string; sharePct: number; tonnes: number }[]` in the frame's order (Carbono orgânico do solo, Biomassa aérea, Biomassa subterrânea, Serrapilheira, Madeira morta), shares adding up to 100 after rounding (largest remainder).

- [ ] **Step 1: Write the failing tests** — `stockComposition` maps the `StockReport.pools` names to those five labels (read `types/mapa.ts` `StockPool` and the stock report builder for the pool keys) and its shares add up to 100. Paraíba: "Estoque total da Paraíba", "235", "milhões", "de toneladas de carbono", "Como a Paraíba se compara à Caatinga?", "Toneladas de carbono por hectare.", "Paraíba 46 t/ha de carbono em cada hectare", "Caatinga 55 t/ha", "Onde está o carbono?", "Como o estoque se divide entre o solo e as partes da vegetação.", headers "Do estoque" / "Toneladas", row "Carbono orgânico do solo 53% 124 milhões". Campina Grande: "Estoque total de Campina Grande", "2,7", label "Campina Grande (PB)", "742 mil". A report with `totalTc` 0 renders "Sem dado de carbono para esta área." only.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per frames `19591:12689` / `19591:13583`. Legend marker "Traço: 46 t/ha, média {da parte analisada | do município}" (the frame's wording).

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12689_Para_ba_Estoque.png` and `19591-13583_Campina_Grande_Estoque.png`.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Estoque tab with KPI cards and the stock composition"`

---

## Branch `feat/territorios-flux-tab`

### Task 10: Fluxo tab

**Files:**
- Modify: `components/territorios/StepChart.tsx` (fluxo case), `components/territorios/StepContent.tsx`, `lib/territorios/storyText.ts`, `config/territorios/storyScript.ts`, `config/territorios/palette.ts` (`FLUX_COLORS` and the tags), `components/territorios/charts/ComparisonBar.tsx`, `app/territorios-graficos.css`, tests

**Interfaces:**
- Consumes: `KpiCard`, `ClassTag` (4).

- [ ] **Step 1: Write the failing tests** — Paraíba: "Saldo das áreas com árvores", tag "Tirou carbono do ar", "53", "milhões", "de toneladas de CO₂e. As áreas com árvores tiraram mais carbono do que lançaram.", "Quanto da área tem árvores?", "Parte da área coberta por árvores, de 0% a 100%.", "Paraíba 19%", "Caatinga 27%", "Quanto carbono em cada hectare com árvores?", "Toneladas de CO₂e tirados do ar por hectare com árvores.", "Paraíba 53 t/ha de CO₂e por hectare com árvores", "Caatinga 68 t/ha". An emission renders tag "Lançou carbono no ar" in `#8f2a20` and the per-hectare subtitle "lançados no ar". No forest: "Não há áreas com árvores mapeadas aqui." and no bars. Fluxo has no "Próxima".

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per frames `19591:12828` / `19591:13723`. The per-hectare cards are left out where the territory and the biome went opposite ways (`FluxChart.perForestHa` null), as today.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** against `19591-12828_Para_ba_Fluxo.png` and `19591-13723_Campina_Grande_Fluxo.png`.

- [ ] **Step 6: Commit** — `git commit -m "feat: rebuild the Fluxo tab with KPI cards and the tree cover bar"`

---

## Branch `feat/territorios-download-sheets`

### Task 11: "Baixar" menu and the A4 sheets

**Files:**
- Create: `components/territorios/DownloadMenu.tsx`, `components/territorios/sheets/SheetDialog.tsx`, `components/territorios/sheets/TabSheet.tsx`, `components/territorios/sheets/OutlineMap.tsx`, `lib/territorios/sheetMap.ts`, `lib/territorios/menuKeys.ts`, `app/territorios-folhas.css`, `public/images/territorios/icones/seta-baixo.svg`, `tests/lib/territoriosSheetMap.test.ts`, `tests/lib/territoriosMenuKeys.test.ts`, `tests/components/territoriosSheets.test.ts`
- Modify: `components/territorios/ReportActions.tsx`, `components/territorios/TerritoriosApp.tsx` (sheet state; every theme requested while "Todas as abas" is open), `lib/territorios/storyTabs.ts` (`sheetPath`), `app/territorios.css` (print rules), tests

**Interfaces:**
- Consumes: every tab's body (`StepContent`) rendered with a `variant: 'screen' | 'sheet'` prop added here (the sheet drops interactive parts: the chart selection, the glossary button), `CaatingaInterativa` text.
- Produces:
  ```ts
  // lib/territorios/menuKeys.ts
  export function menuKey(key: string, index: number, count: number): { focus: number } | { close: true } | null
  // ArrowDown/ArrowUp cycle, Home 0, End count-1, Escape and Tab close
  // lib/territorios/sheetMap.ts
  export function outlinePath(geometry: PolygonalGeometry, box: { width: number; height: number }): { d: string; kmPerPx: number }
  // equirectangular with cos(lat) correction, fitted to the box
  export function scaleBar(kmPerPx: number, preferredKm: number): { km: number; px: number }  // 100 km for a state, 10 km for a municipality, else the largest of 1·2·5×10^n under 40 % of the width
  // lib/territorios/storyTabs.ts
  export function sheetPath(origin: string, recorteId: string, featureId: string, step: StepId): string // Território without etapa
  ```

- [ ] **Step 1: Write the failing tests** — `menuKey('ArrowDown', 1, 2)` `{ focus: 0 }`, `menuKey('Escape', 0, 2)` `{ close: true }`; `sheetPath('https://beta-carbono-caatinga.oca.ufcg.edu.br', 'estados', 'paraiba', 'territorio')` = `'https://beta-carbono-caatinga.oca.ufcg.edu.br/territorios?recorte=estados&feicao=paraiba'` and with `'chuva'` ends in `&etapa=chuva`; `outlinePath` of a 1° square fits the box and keeps its aspect; `scaleBar` for a state returns 100 km. `ReportActions` markup: the trigger has `aria-haspopup="menu"` and `aria-expanded="false"`; the open menu has `role="menu"`, `aria-label="O que baixar"`, items "Só esta aba" / "Chuva · 1 página" and "Todas as abas" / "6 páginas A4 em um único arquivo". `TabSheet` for Paraíba Território: "Painel do recorte territorial · {date}", "Território", "Paraíba", "Recorte: estado · Recorte paraibano dentro da Caatinga", "N", "100 km", "Fonte dos dados: IBGE (limites territoriais e limite do bioma)", the link above.

- [ ] **Step 2: Run them and see them fail.**

- [ ] **Step 3: Implement** per the A4 handoff (spec, "'Baixar' and the A4 sheets") and frames `19591:15361`–`16024`. The dialog is a portal over the page (`role=dialog`, `aria-modal`, `aria-label="Painel em PDF"`), focus trapped, Esc closes and returns focus to "Baixar". "Baixar PDF" calls `window.print()`; `@media print` hides everything but `.territorios-folha` (one per page, `@page { size: A4; margin: 0 }`, `break-after: page`). The sheet for a theme still loading shows "Carregando os dados" and the print button is disabled until every wanted sheet has settled. Remove the interim `window.print()` of Task 1.

- [ ] **Step 4: Run the tests and see them pass.**

- [ ] **Step 5: Rendered check** of the dialog (CDP or extension session) against `19591-15361_A4_Para_ba_Territ_rio.png` and `19591-15430_A4_Para_ba_Chuva.png`; print to PDF with headless Chrome (`--print-to-pdf`) from a page with the dialog open if reachable, and check six pages for "Todas as abas".

- [ ] **Step 6: Commit** — `git commit -m "feat: download the Territórios tabs as A4 sheets from a Baixar menu"`
