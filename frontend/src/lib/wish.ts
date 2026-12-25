import type { Donor } from './types'

/** "Happy birthday, {name}!" with the name filled in, or a clean "Happy birthday!" when nobody wrote one. */
const fill = (text: string, name: string) => name ? text.replaceAll('{name}', name) : text.replace(/(,| of| for| to)?\s*\{name\}/g, '').replace(/([!?.])\.$/, '$1').trim()

/** What we say to someone who gives on a special day. Empty for every other gift. */
export function wishFor(d: Pick<Donor, 'occasion' | 'honouree'>, occasions: { name: string; wish?: string }[]): string {
  if (!d.occasion) return ''
  const text = occasions.find((o) => o.name === d.occasion)?.wish
  return text ? fill(text, d.honouree) : `${d.occasion}${d.honouree ? `, ${d.honouree}` : ''}.`
}
