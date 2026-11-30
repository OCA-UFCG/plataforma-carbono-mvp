# Territórios: the title band and the tabs stay at the top

Short design, 2026-11-30.

## Intent

In the Recorte territorial report, the band at the top (eyebrow "Território",
the territory's name, its subtitle, the "Recorte" and "Localização" badges,
"Baixar" and "Compartilhar") scrolls away with the page. The team asked for it
to stay at the top, as it does in the HTML prototype the redesign's handoff
names as its behavior reference (the "Paraíba" artifact). The visitor keeps
seeing which territory the report is about and keeps the buttons that change,
download and share it at hand, wherever they are in a long tab.

## Goals

- The band and the tab bar under it stay stuck under the site header while the
  page scrolls, as one block.
- The map column and the scroll that a change of tab makes keep landing right
  under that block, whatever its height (a long name wraps the title; narrow
  desktops wrap the badges).
- A control reached with the keyboard is never left hidden under the block.

## Non-goals

- No compact "stuck" state: the band keeps its size and spacing (Figma
  19591:12020, 40 px above). The prototype draws 24 px above; that is not part
  of this change.
- No change below 860 px, where nothing in the report sticks today.
- No change to the gallery of types, whose band is the section's intro (title
  and lead) and has no tabs.

## Anti-goals

- Anything a mouse user sees in the band, the tabs or the report other than
  their staying put (accessibility spec, decision 2).
- A second scroll container (see Approaches).

## Approaches

- **A. Sticky in the page's one scroll (chosen).** Wrap the band and the tabs
  in one `position: sticky` block under the site header; measure its height
  and add it to `--topo-fixo`, which the map column and the report already
  read. While the report scrolls it looks exactly like the prototype; at the
  end of the page the site footer still comes in and pushes the block up with
  the section. Keeps call 1 of the 2026-11-27 spec (one page scroll).
- **B. The prototype's app shell.** The page a screen high, the content column
  with its own `overflow-y: auto`. Faithful to the prototype, but the footer
  leaves the page, and the wheel, Page Down and find-in-page start depending on
  where the focus or the pointer is. Rejected by the user in favor of A.

## Design (as decided)

- The block sticks on every screen that has tabs: the chooser and the report.
- `--topo-fixo` becomes the site header plus the measured block (a
  ResizeObserver writes the block's height into a custom property while it is
  mounted), and drops back to the site header alone below 860 px.
- While the block is stuck, what scrolls under it carries its height as
  `scroll-margin-top`, so tabbing never ends under it. Not as a
  `scroll-padding-top` on `<html>`: that would cover the block too, and
  focusing one of its own controls ("Baixar"'s menu, a tab) or a header link
  would scroll the page (final review, 2026-11-30).
- Choosing a tab in the stuck bar brings the new tab's top under the block, as
  the buttons between tabs already do (spec 2026-11-27: "scrolls the content
  to the top"); the focus stays on the tab.
- The block sits over the report and the chooser (map controls included) and
  under the site header, the fullscreen map and the sheets dialog. The
  "Baixar" menu still opens over the map column.

## Left to the builder

- Exact z-index value within those bounds.
- Whether the measured height lives on `<html>` or on the section, as long as
  `scroll-padding-top` can read it.

## Revision: option B on the report (2026-11-30)

Seeing PR #202, the user pointed at the prototype's two scrollbars: its content
column scrolls on its own, beside the map, while the PR scrolled the whole
page. They chose B for the report, with the site footer at the end of the
content column.

- On a desktop screen (`screen and (min-width: 860px)`) the report is one
  screen high: the section is a column of the stuck block and the report, the
  report's row fills the rest, its content column (`.territorios-relatorio-rolagem`)
  scrolls on its own and the map fills the column beside it. The page does not
  scroll.
- The site footer ends the content column, from the page's left edge to the
  map; the page's own footer hides. The page passes the footer to
  `TerritoriosApp` as a prop. Inside `<main>` it is no longer the page's
  `contentinfo` landmark on that screen.
- The gutter moves from the report into the content column, so the column and
  its footer start at the page's edge; the map keeps its 42% of the row less
  the gutter.
- The column is `position: relative`: the charts' absolutely positioned parts
  scroll with it instead of stretching the page.
- A change of tab brings the column back to its start. A control reached with
  Tab stops above the buttons stuck at the column's foot through a bottom
  scroll margin on the tab's content (the page's `scroll-padding-bottom` is
  gone, for the reason the top one went).
- Unchanged: the chooser (the page scrolls, the block sticks), below 860 px,
  and print, where the page flows as before.
