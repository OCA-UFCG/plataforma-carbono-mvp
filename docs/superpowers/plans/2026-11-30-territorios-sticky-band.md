# Territórios sticky band Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On desktop, the Territórios title band and the tab bar stay stuck under the site header while the page scrolls, on the chooser and the report.

**Architecture:** A new `ReportTop` wrapper puts `ReportBand` and `ReportTabs` in one `position: sticky` block and, while stuck, writes its measured height into `--topo-faixa` on `<html>`. `--topo-fixo`, which the map column and the report already read, becomes the site header plus that height. `<html>` takes `scroll-padding-top: var(--topo-fixo)` while the block exists, so focus and `scrollIntoView` clear it; the report's own `scroll-margin-top` drops to 0 there so the two do not add up.

**Tech Stack:** Next.js 16, React 19, plain CSS (`app/territorios*.css`), vitest in the node environment (`renderToStaticMarkup`, stylesheet reads).

**Spec:** `docs/superpowers/specs/2026-11-30-territorios-sticky-band-design.md`

## Global Constraints

- Only at `min-width: 860px`; below it nothing new sticks and `--topo-fixo` stays the site header alone.
- Nothing a mouse user sees changes except the block staying put (accessibility spec, decision 2): no compact state, the band keeps its 40 px above (Figma 19591:12020).
- The gallery of types (`screen === 'intro'`) does not stick.
- Stacking: the block over the report and the chooser, under the site header (`z-index: 50`), the fullscreen map (`50`) and the sheets dialog (`60`); use `z-index: 10`.
- Source comments in English; CSS classes follow the file's `territorios-*` Portuguese names.
- Commits carry no co-author trailer. CI does not run `npm test`: run it locally.

## Review Focus

1. A long territory name (e.g. an APA or indigenous land) wraps the title to two lines: the map column and the tab scroll must land under the taller block — Task 3, step 3.
2. A window resized across 860 px on an open report: the block unsticks and `--topo-fixo` falls back to the header alone — pinned by the ≤859 override test in Task 1.
3. "Baixar" opened while stuck over the map column: its menu shows over the map, not under it — Task 3, step 3.
4. The map in fullscreen while the block is stuck: the map covers the block — pinned by the z-index test in Task 1, seen in Task 3.
5. Shift+Tab back up a long tab: a focused control never ends under the block — pinned by the `scroll-padding-top` test in Task 1 and the `topClearance` test in Task 2, seen in Task 3.

---

### Task 1: The sticky block and its measured height

**Files:**
- Create: `components/territorios/ReportTop.tsx`
- Modify: `components/territorios/TerritoriosApp.tsx:459-486` (wrap the band and the tabs)
- Modify: `app/territorios.css:19-21` (`--topo-fixo`)
- Modify: `app/territorios-relatorio.css` (sticky rule, scroll padding, the report's scroll margin; next to the existing `@media (min-width: 860px)` block at ~322)
- Test: `tests/components/territoriosReport.test.ts` (new `describe('ReportTop')`), `tests/lib/territoriosStickyCss.test.ts` (new)

**Interfaces:**
- Produces: `export default function ReportTop({ stuck, children }: { stuck: boolean; children: ReactNode })`, a `'use client'` component rendering `<div class="territorios-topo">` or, stuck, `<div class="territorios-topo territorios-topo--fixo">`. While `stuck`, a `ResizeObserver` on that div sets `document.documentElement.style.setProperty('--topo-faixa', `${height}px`)` from `getBoundingClientRect().height`; the cleanup disconnects and calls `removeProperty('--topo-faixa')`.
- Produces (CSS): `--topo-fixo` = site header + block on desktop; `html:has(.territorios-topo--fixo)` carries `scroll-padding-top: var(--topo-fixo)` at ≥860 px. Task 2 reads both through computed styles.

- [ ] **Step 1: Write the failing tests**

In `tests/components/territoriosReport.test.ts`:

```ts
describe('ReportTop', () => {
  it('sticks the band and the tabs as one block on the chooser and the report', () => {
    const markup = renderToStaticMarkup(createElement(ReportTop, { stuck: true }, createElement('p', null, 'faixa')))
    expect(markup).toBe('<div class="territorios-topo territorios-topo--fixo"><p>faixa</p></div>')
  })

  it('leaves the gallery\'s band in the page\'s flow', () => {
    const markup = renderToStaticMarkup(createElement(ReportTop, { stuck: false }, createElement('p', null, 'faixa')))
    expect(markup).toBe('<div class="territorios-topo"><p>faixa</p></div>')
  })
})
```

New `tests/lib/territoriosStickyCss.test.ts`, with a helper `mediaRule(file: string, query: string, selector: string): Record<string, string>` that reads `app/<file>`, walks every `@media <query> {` block with brace matching (there can be several with the same query), and returns the declarations of the first `selector {…}` inside one; it throws when none matches. Top-level rules use the same parsing as `rule()` in `tests/lib/marketingType.test.ts`. Cases:

```ts
it('sticks the block under the site header on a desktop, over the report and under the header and the fullscreen map', () => {
  const props = mediaRule('territorios-relatorio.css', '(min-width: 860px)', '.territorios-topo--fixo')
  expect(props.position).toBe('sticky')
  expect(props.top).toBe('var(--header-height, 0px)')
  expect(Number(props['z-index'])).toBeGreaterThan(3)   // the maps' own controls go up to 3
  expect(Number(props['z-index'])).toBeLessThan(50)     // SiteHeader and the fullscreen map
})

it('counts the stuck block in --topo-fixo on a desktop and only the header below 860 px', () => {
  expect(rule('territorios.css', ':root')['--topo-fixo']).toBe('calc(var(--header-height, 0px) + var(--topo-faixa, 0px))')
  expect(mediaRule('territorios.css', '(max-width: 859px)', ':root')['--topo-fixo']).toBe('var(--header-height, 0px)')
})

it('keeps a focused control clear of the block, without the report adding its own offset on top', () => {
  expect(mediaRule('territorios-relatorio.css', '(min-width: 860px)', 'html:has(.territorios-topo--fixo)')['scroll-padding-top']).toBe('var(--topo-fixo)')
  expect(mediaRule('territorios-relatorio.css', '(min-width: 860px)', '.territorios-relatorio')['scroll-margin-top']).toBe('0')
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run tests/components/territoriosReport.test.ts tests/lib/territoriosStickyCss.test.ts`
Expected: FAIL — `ReportTop` cannot be resolved; the CSS helper throws "no … rule".

- [ ] **Step 3: Implement**

- `ReportTop.tsx` as in Interfaces, importing `@/app/territorios-relatorio.css` like its siblings; a doc comment saying why the height is measured (a long name or the badges wrap, and the map and the tab scroll sit under the block).
- `territorios.css`: `--topo-fixo: calc(var(--header-height, 0px) + var(--topo-faixa, 0px));` with its comment updated (the header and, on a desktop, the band and the tabs, measured by `ReportTop`), and right after the `:root` block an `@media (max-width: 859px) { :root { --topo-fixo: var(--header-height, 0px); } }`.
- `territorios-relatorio.css`, in an `@media (min-width: 860px)` block: `.territorios-topo--fixo { position: sticky; top: var(--header-height, 0px); z-index: 10; }`, `html:has(.territorios-topo--fixo) { scroll-padding-top: var(--topo-fixo); }` and `.territorios-relatorio { scroll-margin-top: 0; }`, each with a one-line why. Update the "A change of tab brings the report's top under the site's sticky header" comment at `.territorios-relatorio` to say it is the narrow screens' offset now.
- `TerritoriosApp.tsx`: `<ReportTop stuck={screen !== 'intro'}>` around `<ReportBand>…</ReportBand>` and the `screen !== 'intro' && <ReportTabs …/>`, one tree on every screen so the band's heading is not remounted.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/components/territoriosReport.test.ts tests/lib/territoriosStickyCss.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/territorios/ReportTop.tsx components/territorios/TerritoriosApp.tsx app/territorios.css app/territorios-relatorio.css tests/components/territoriosReport.test.ts tests/lib/territoriosStickyCss.test.ts
git commit -m "feat: keep the Territórios band and tabs at the top on desktop"
```

### Task 2: A tab chosen in the stuck bar opens at its top

**Files:**
- Create: `lib/territorios/scrollClearance.ts`
- Modify: `components/territorios/TerritoriosApp.tsx:376-387` (`openTab`) and `:480-485` (`onSelect`)
- Modify: `components/territorios/ThemeStep.tsx:51-55`
- Test: `tests/lib/territoriosScrollClearance.test.ts` (new)

**Interfaces:**
- Consumes: `scroll-padding-top` on `<html>` and `scroll-margin-top` on the report, from Task 1.
- Produces: `export function topClearance(el: Element): number` — how far from the viewport's top `el` must sit to be clear of what sticks there: `<html>`'s computed `scroll-padding-top` plus `el`'s computed `scroll-margin-top`, each `parseFloat(...) || 0` (a value of `auto` counts as 0).

- [ ] **Step 1: Write the failing test**

In node, stub `globalThis.document = { documentElement: htmlStub }` and `globalThis.getComputedStyle = (el) => styles.get(el)`, restoring both in `afterEach`.

```ts
it('adds the page\'s scroll padding to the element\'s scroll margin', () => {
  // desktop: html 271px, report 0px → 271
  expect(topClearance(report)).toBe(271)
})
it('falls back to the element\'s margin where the page has no padding', () => {
  // narrow: html 'auto', report 76px → 76
  expect(topClearance(report)).toBe(76)
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run tests/lib/territoriosScrollClearance.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

- `topClearance` in `lib/territorios/scrollClearance.ts`.
- `TerritoriosApp.tsx`: extract `scrollToReport()` from `openTab` — scroll the report to `block: 'start'`, `behavior: 'instant'` when `report.getBoundingClientRect().top < topClearance(report)`. `openTab` keeps setting `focusPanelRef` and calls it; a new `selectTab(step)` does `setTab(step)` and `scrollToReport()` without moving the focus (the tab button stays mounted and keeps it), and is passed as `ReportTabs`' `onSelect`. Update `openTab`'s doc comment ("under the site's header" → under what sticks at the top).
- `ThemeStep.tsx`: the focused control counts as off screen when `box.top < topClearance(focused)` instead of `box.top < 0`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/lib/territoriosScrollClearance.test.ts tests/components/territoriosReport.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/territorios/scrollClearance.ts components/territorios/TerritoriosApp.tsx components/territorios/ThemeStep.tsx tests/lib/territoriosScrollClearance.test.ts
git commit -m "feat: open a Territórios tab at its top under the stuck band"
```

### Task 3: Verify it on the rendered page

**Files:** none changed unless a check fails (fix in the owning task's files, own commit).

- [ ] **Step 1: Whole suite, lint, types, build**

Run: `npm test && npm run lint && npx tsc --noEmit && npx next build --webpack`
Expected: all pass. (The worktree borrows the main checkout's `node_modules` by symlink; Turbopack refuses it, hence `--webpack`, and CI covers the default build. Stage files by name: the symlink shows as `?? node_modules`.)

- [ ] **Step 2: Dev server**

Copy `.env.local` in, run `npx next dev --webpack -p <free port>` (check `ss -ltnp`), open `/territorios` at 1436 px wide and ~800 high.

- [ ] **Step 3: Checks, each by measuring boxes, not by eye alone**

- Gallery: the band scrolls away (no `territorios-topo--fixo`, `--topo-faixa` unset).
- Chooser (Estado): band and tabs stay; `html` `--topo-faixa` equals the block's height.
- Report, Paraíba, a long tab (Uso da terra): after scrolling, the block's top is 76 and the map's top equals the block's bottom; the content passes under the block.
- A long name (an APA or indigenous land) wrapping the title: same, with the taller block.
- Click a tab in the stuck bar mid-page: the new tab's title sits right under the block; the focus stays on the tab.
- The way-on button at the foot of a tab: same, with the focus on the new title.
- "Baixar" while stuck: the menu draws over the map column.
- Map fullscreen while stuck: the map covers the block; leaving it restores the stuck state.
- Shift+Tab up through a tab: no focused control ends under the block.
- Scroll to the footer: the block goes up with the section.
- Resize to 800 px: nothing sticks; the map's offset is back to 76. Back to the gallery from a report: `--topo-faixa` removed.

- [ ] **Step 4: Accessibility checks**

Run `npm run a11y` (public routes) and `npm run a11y:screens -- capture` on main and on the branch, then `compare`. Expected: no axe violations; no screen diff (the routes are captured unscrolled, where nothing changes).

- [ ] **Step 5: Clean up**

Stop the dev server by its pid; delete `.env.local`, the `node_modules` symlink and `.next` from the worktree.
