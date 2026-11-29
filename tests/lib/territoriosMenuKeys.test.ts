import { describe, expect, it } from 'vitest'
import { menuKey } from '@/lib/territorios/menuKeys'

// The "Baixar" menu's keys (spec, "'Baixar' and the A4 sheets"; handoff
// 19591:17345): ↑ ↓ cycle, Home and End go to the ends, Esc and Tab close.
describe('menuKey', () => {
  it('cycles down and up through the items', () => {
    expect(menuKey('ArrowDown', 0, 2)).toEqual({ focus: 1 })
    expect(menuKey('ArrowDown', 1, 2)).toEqual({ focus: 0 })
    expect(menuKey('ArrowUp', 1, 2)).toEqual({ focus: 0 })
    expect(menuKey('ArrowUp', 0, 2)).toEqual({ focus: 1 })
  })

  it('goes to the first and the last item', () => {
    expect(menuKey('Home', 1, 2)).toEqual({ focus: 0 })
    expect(menuKey('End', 0, 2)).toEqual({ focus: 1 })
  })

  it('closes on Escape and on Tab', () => {
    expect(menuKey('Escape', 0, 2)).toEqual({ close: true })
    expect(menuKey('Tab', 1, 2)).toEqual({ close: true })
  })

  it('leaves every other key to the page', () => {
    for (const key of ['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'a', 'PageDown']) {
      expect(menuKey(key, 0, 2)).toBeNull()
    }
  })

  it('stays on a lone item', () => {
    expect(menuKey('ArrowDown', 0, 1)).toEqual({ focus: 0 })
    expect(menuKey('ArrowUp', 0, 1)).toEqual({ focus: 0 })
  })
})
