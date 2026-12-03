export const CURRENCIES = ["CLP", "USD", "EUR", "MXN", "ARS", "BRL", "GBP"] as const

export function formatMoney(value: number, currency = "CLP"): string {
  const code = CURRENCIES.includes(currency as (typeof CURRENCIES)[number]) ? currency : "CLP"
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: code,
    maximumFractionDigits: code === "CLP" ? 0 : 2,
  }).format(value)
}

export function formatCLP(value: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDay(ymd: string): string {
  const [y, m, d] = ymd.slice(0, 10).split("-")
  if (!y || !m || !d || y.length !== 4) return ymd
  return `${d.padStart(2, "0")} ${m.padStart(2, "0")} ${y}`
}

export function formatObra(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDay(value)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return /^\d{4}-\d{2}-\d{2}/.test(value) ? formatDay(value.slice(0, 10)) : value
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
  return formatDay(parts)
}

export function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Santiago",
  }).format(date)
}

export function todayYMD(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

export function parseAmount(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "")
  if (!digits) return 0
  const value = Number(digits)
  return Number.isFinite(value) ? value : 0
}

export function parsePercent(raw: string): number {
  const value = Number(raw.replace(",", "."))
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100) / 100
}
