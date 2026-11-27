// A big figure as a screen reader says it: "93 por cento" for "93 %". The
// report's KPI cards print the number and its unit apart (Figma 19591:11849),
// and a unit symbol read letter by letter ("km", "dois") says nothing.

const UNIT_WORDS: Record<string, string> = {
  '%':       'por cento',
  'km²':     'quilômetros quadrados',
  'ha':      'hectares',
  'mm':      'milímetros',
  't/ha':    'toneladas por hectare',
  'mil':     'mil',
  'milhões': 'milhões',
}

/**
 * The value as it is printed, pt-BR ("52.361", "6,1", "< 0,1"), and its unit
 * in words; a unit the table does not know reads as written.
 */
export function spokenValue(value: string, unit?: string): string {
  const number = value.replace(/^<\s*/, 'menos de ')
  if (!unit) return number
  return `${number} ${UNIT_WORDS[unit] ?? unit}`
}
