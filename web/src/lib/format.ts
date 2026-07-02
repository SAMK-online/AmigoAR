export function currency(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`
}

export function preciseCurrency(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function compactCurrency(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `$${(value / 1000).toLocaleString("en-US", {
      maximumFractionDigits: 1,
    })}k`
  }
  return `$${Math.round(value)}`
}

export function formatDate(value: Date | null): string {
  if (!value) return "—"
  return value.toISOString().slice(0, 10)
}

/** Convert a Date to a yyyy-mm-dd string for <input type="date"> value. */
export function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Parse a yyyy-mm-dd input value into a UTC-midnight Date. */
export function fromDateInputValue(value: string): Date {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1))
}
