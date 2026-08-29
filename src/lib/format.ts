const mmkFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

export function formatMMK(amount: number): string {
  const sign = amount < 0 ? '-' : ''
  return `${sign}${mmkFormatter.format(Math.abs(Math.round(amount)))} MMK`
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`
}

export function formatDays(days: number): string {
  if (days < 1) return 'less than 1 day'
  if (days < 45) return `${Math.round(days)} days`
  return `${(days / 30).toFixed(1)} months`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
