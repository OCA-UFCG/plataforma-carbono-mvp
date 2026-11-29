// The keys of the report's "Baixar" menu (spec, "'Baixar' and the A4 sheets";
// handoff 19591:17345, "Baixar (menu suspenso)"), as a pure rule the menu
// (components/territorios/DownloadMenu.tsx) applies to its items.

/**
 * What a key does on the item at `index` of `count`: ↓ and ↑ move the focus,
 * cycling past either end; Home and End go to the first and the last; Esc
 * and Tab close the menu. Null for any other key, which the page keeps.
 */
export function menuKey(key: string, index: number, count: number): { focus: number } | { close: true } | null {
  switch (key) {
    case 'ArrowDown': return { focus: (index + 1) % count }
    case 'ArrowUp':   return { focus: (index - 1 + count) % count }
    case 'Home':      return { focus: 0 }
    case 'End':       return { focus: count - 1 }
    case 'Escape':
    case 'Tab':       return { close: true }
    default:          return null
  }
}
