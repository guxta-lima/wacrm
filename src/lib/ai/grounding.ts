/**
 * Knowledge-only guard, checked after the model replies: every number and
 * month name in the reply must be written in the retrieved excerpts. The
 * prompt already forbids invented dates, amounts and examples, but a
 * model still slips one in now and then ("January's is due on February
 * 20"); this makes the rule hold regardless of the model.
 */

const MONTHS = [
  // pt
  'janeiro', 'fevereiro', 'março', 'marco', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  // es
  'enero', 'febrero', 'marzo', 'mayo', 'junio', 'julio', 'septiembre',
  'octubre', 'noviembre', 'diciembre',
  // en
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
]

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ')
}

/** Digit runs, with the thousands/decimal separators dropped so "4,8",
 *  "4.8" and "81.000" compare by their digits. */
function numbers(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/[.,]/g, ''))
}

function months(text: string): string[] {
  const words = normalize(text).match(/\p{L}+/gu) ?? []
  return words.filter((w) => MONTHS.includes(w))
}

/**
 * The numbers and month names the reply uses that the excerpts never
 * mention. Empty means the reply is grounded on these two counts.
 */
export function unsupportedFacts(reply: string, knowledge: string[]): string[] {
  const source = knowledge.join('\n')
  const known = new Set([...numbers(source), ...months(source)])
  const used = [...numbers(reply), ...months(reply)]
  return [...new Set(used.filter((fact) => !known.has(fact)))]
}
