'use client'

/* eslint-disable @next/next/no-img-element -- fixed-size icons */
// The overlay "Baixar" opens (spec, "'Baixar' and the A4 sheets"; handoff
// 19591:17345, "Folha A4"): the A4 sheets over the page, under a bar with
// "Baixar PDF", the browser's print, and "Fechar". A modal dialog: the focus
// stays in it, Esc and "Fechar" close it, and the focus goes back to
// "Baixar". Printing outputs the sheets alone, one per page
// (territorios.css, territorios-folhas.css).

import { useEffect, useRef, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { UI_ICONS } from '@/config/territorios/icons'
import { SHEET_SCRIPT } from '@/config/territorios/storyScript'
import '@/app/territorios-relatorio.css'
import '@/app/territorios-folhas.css'

export interface SheetPanelProps {
  /** Every sheet has settled, so the print shows no "Carregando os dados". */
  ready:     boolean
  onClose:   () => void
  /** The sheets. */
  children?: ReactNode
  panelRef?: Ref<HTMLDivElement>
}

/** The dialog itself, without the portal and the keys of SheetDialog. */
export function SheetPanel({ ready, onClose, children, panelRef }: SheetPanelProps) {
  return (
    <div
      ref={panelRef}
      className="territorios-folhas"
      role="dialog"
      aria-modal="true"
      aria-label={SHEET_SCRIPT.dialog}
      tabIndex={-1}
    >
      <div className="territorios-folhas-barra">
        <button
          type="button"
          className="territorios-acao territorios-acao--baixar"
          disabled={!ready}
          onClick={() => window.print()}
        >
          {SHEET_SCRIPT.print}
          <img src={UI_ICONS.download} alt="" width={18} height={18} />
        </button>
        <button type="button" className="territorios-acao territorios-acao--compartilhar" onClick={onClose}>
          {SHEET_SCRIPT.close}
        </button>
      </div>
      <div className="territorios-folhas-paginas" aria-busy={!ready}>{children}</div>
    </div>
  )
}

export interface SheetDialogProps extends Omit<SheetPanelProps, 'panelRef'> {
  /** Id of the control that takes the focus back once the dialog closes. */
  returnFocusTo: string
}

/** The enabled controls the Tab key cycles through, in order. */
function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')]
}

export default function SheetDialog({ ready, onClose, children, returnFocusTo }: SheetDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)

  // The dialog takes the focus, without moving the page under it, and gives
  // it back to "Baixar" when it leaves.
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
    return () => document.getElementById(returnFocusTo)?.focus({ preventScroll: true })
  }, [returnFocusTo])

  // Esc closes it; Tab cycles between the bar's buttons, never out to the
  // page, and brings back a focus that left the dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current
      if (!panel) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusables(panel)
      const at = document.activeElement
      if (items.length === 0) {
        event.preventDefault()
        panel.focus({ preventScroll: true })
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (!panel.contains(at)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && (at === first || at === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && at === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return createPortal(
    <SheetPanel ready={ready} onClose={onClose} panelRef={panelRef}>
      {children}
    </SheetPanel>,
    document.body,
  )
}
