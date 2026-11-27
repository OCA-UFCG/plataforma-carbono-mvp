// The class of a figure as a pill at the top right of its card (Figma
// 19591:11849, "Tag de classe"): a rain year's class, or which way a flux
// goes. The words name the class, so color is never the only signal.

import '@/app/territorios-kpi.css'
import { CLASS_TAG_COLORS } from '@/config/territorios/palette'

export interface ClassTagProps {
  kind:  'seco' | 'normal' | 'chuvoso' | 'removal' | 'emission'
  label: string
}

export default function ClassTag({ kind, label }: ClassTagProps) {
  const { text, fill, border } = CLASS_TAG_COLORS[kind]
  return (
    <span className={`territorios-tag territorios-tag--${kind}`} style={{ color: text, background: fill, borderColor: border }}>
      {label}
    </span>
  )
}
