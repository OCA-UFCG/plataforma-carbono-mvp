'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import '@/app/territorios-relatorio.css'

export interface ReportTopProps {
  /** True on the chooser and the report, the screens with tabs; the gallery's band scrolls with the page. */
  stuck:    boolean
  /** The title band and, when stuck, the tab bar under it. */
  children: ReactNode
}

/**
 * The band and the tabs as one block, stuck under the site header on a
 * desktop (territorios-relatorio.css) so the territory's name and its buttons
 * stay in view down a long tab, as the redesign's prototype keeps them.
 *
 * The block's height is not fixed: a long name wraps the title and a narrow
 * window wraps the badges. While stuck it writes that height into
 * --topo-faixa on <html>, which --topo-fixo adds to the site header's, so the
 * map column, the scroll of a change of tab and the focus all land under it.
 */
export default function ReportTop({ stuck, children }: ReportTopProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const block = ref.current
    if (!stuck || !block) return
    const root = document.documentElement.style
    const measure = () => root.setProperty('--topo-faixa', `${block.getBoundingClientRect().height}px`)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(block)
    return () => {
      observer.disconnect()
      root.removeProperty('--topo-faixa')
    }
  }, [stuck])

  return (
    <div ref={ref} className={stuck ? 'territorios-topo territorios-topo--fixo' : 'territorios-topo'}>
      {children}
    </div>
  )
}
