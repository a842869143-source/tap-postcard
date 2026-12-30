// Keep compact Chinese button names and their quotes together. Canvas has
// no line-breaking engine, so both the still card and GIF use this wrapper.
export function wrap(text: string, limit: number, measure: (s: string) => number) {
  const rows: string[] = []
  let row = ''
  const fits = (s: string) => measure(s) <= limit
  const parts =
    text.match(
      /(?:「[^」\n]{1,12}」|[A-Za-z0-9]+(?:[’':-][A-Za-z0-9]+)*|\s+|[^\s])[，。？！、：；」』）》】”’,.:;!?]*/gu,
    ) ?? []
  for (const part of parts) {
    const tokens = fits(part) ? [part] : Array.from(part)
    for (const token of tokens) {
      if (!row && !token.trim()) continue
      if (row && !fits(row + token)) {
        let prefix = ''
        if (/^[，。？！、：；」』）》】”’！,.:;!?]/u.test(token) || /[「『（《【“‘]$/u.test(row)) {
          const letters = Array.from(row.trimEnd())
          const carry = letters.pop() ?? ''
          if (letters.length && fits(carry + token)) {
            row = letters.join('')
            prefix = carry
          }
        }
        rows.push(row.trimEnd())
        row = prefix
      }
      if (row || token.trim()) row += token
    }
  }
  if (row.trim()) rows.push(row.trimEnd())
  return rows
}
