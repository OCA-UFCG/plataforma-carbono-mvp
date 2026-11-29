'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import '@/app/territorios-relatorio.css'
import '@/app/territorios-folhas.css'
import { REPORT } from '@/config/territorios/chooserScript'
import { UI_ICONS } from '@/config/territorios/icons'
import { STEPS, STEP_LABELS } from '@/config/territorios/story'
import { SHEET_SCRIPT } from '@/config/territorios/storyScript'
import { isPlainKey } from '@/lib/territorios/chartScale'
import { menuKey } from '@/lib/territorios/menuKeys'
import type { SheetScope } from '@/lib/territorios/storyTabs'
import type { StepId } from '@/types/territorios'

/** The trigger's id, where the sheets' dialog hands the focus back when it closes. */
export const DOWNLOAD_TRIGGER_ID = 'territorios-baixar'
const MENU_ID = 'territorios-baixar-menu'

export interface DownloadMenuProps {
  /** The open tab, which "Só esta aba" names; null disables the trigger. */
  tab:      StepId | null
  onChoose: (scope: SheetScope) => void
}

/**
 * "Baixar" and its menu (Figma 19591:11849, "Baixar (menu suspenso)"; spec,
 * "'Baixar' and the A4 sheets"): the open tab's sheet or every tab's. Enter,
 * Space or ↓ on the trigger opens it on its first item; ↑ ↓ Home End move
 * between the items (menuKey); Esc closes it back on the trigger; Tab and a
 * click outside close it. The menu stays in the page while closed, so the
 * trigger's aria-controls always names it.
 */
export default function DownloadMenu({ tab, onChoose }: DownloadMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  /** The item to focus once the menu shows, set by whatever opened it. */
  const focusOnOpen = useRef<number | null>(null)

  const items: { scope: SheetScope; title: string; note: string }[] = [
    { scope: 'tab', title: SHEET_SCRIPT.thisTab, note: SHEET_SCRIPT.thisTabNote(tab ? STEP_LABELS[tab] : '') },
    { scope: 'all', title: SHEET_SCRIPT.allTabs, note: SHEET_SCRIPT.allTabsNote(STEPS.length) },
  ]
  const disabled = tab === null
  const shown = open && !disabled

  // The items are hidden until the menu shows; only then can they take the focus.
  useEffect(() => {
    if (!shown || focusOnOpen.current === null) return
    itemRefs.current[focusOnOpen.current]?.focus()
    focusOnOpen.current = null
  }, [shown])

  // A press anywhere outside closes it, leaving the focus where the press put it.
  useEffect(() => {
    if (!shown) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [shown])

  function openOn(index: number) {
    focusOnOpen.current = index
    setOpen(true)
  }

  function closeToTrigger() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' || !isPlainKey(event)) return
    event.preventDefault()
    if (shown) itemRefs.current[0]?.focus()
    else openOn(0)
  }

  function onItemKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!isPlainKey(event)) return
    const action = menuKey(event.key, index, items.length)
    if (!action) return
    if ('focus' in action) {
      event.preventDefault()
      itemRefs.current[action.focus]?.focus()
    } else if (event.key === 'Tab') {
      // The focus moves on from the trigger's place in the page, as Tab would.
      setOpen(false)
    } else {
      event.preventDefault()
      closeToTrigger()
    }
  }

  function choose(scope: SheetScope) {
    setOpen(false)
    onChoose(scope)
  }

  return (
    <div ref={rootRef} className="territorios-baixar">
      <button
        ref={triggerRef}
        id={DOWNLOAD_TRIGGER_ID}
        type="button"
        className="territorios-acao territorios-acao--baixar"
        aria-haspopup="menu"
        aria-expanded={shown}
        aria-controls={MENU_ID}
        disabled={disabled}
        onClick={() => (shown ? setOpen(false) : openOn(0))}
        onKeyDown={onTriggerKeyDown}
      >
        {REPORT.download}
        <img src={UI_ICONS.download} alt="" width={18} height={18} />
        <img className="territorios-baixar-seta" src={UI_ICONS.downloadMenu} alt="" width={18} height={18} />
      </button>
      <div id={MENU_ID} className="territorios-baixar-menu" role="menu" aria-label={SHEET_SCRIPT.menu} hidden={!shown}>
        {items.map((item, i) => (
          <button
            key={item.scope}
            ref={(el) => { itemRefs.current[i] = el }}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="territorios-baixar-item"
            onClick={() => choose(item.scope)}
            onKeyDown={(event) => onItemKeyDown(event, i)}
          >
            <span className="territorios-baixar-item-titulo">{item.title}</span>
            <span className="territorios-baixar-item-nota">{item.note}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
