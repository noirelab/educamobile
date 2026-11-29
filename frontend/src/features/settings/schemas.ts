export function changedValues(original: Record<string, number>, draft: Record<string, string>): Record<string, number> | null {
  const changed: Record<string, number> = {}
  for (const [key, value] of Object.entries(draft)) {
    const number = Number(value.replace(',', '.'))
    if (value.trim() === '' || Number.isNaN(number)) return null
    if (number !== original[key]) changed[key] = number
  }
  return changed
}
