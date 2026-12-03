import type { Doc, PlanId } from "@/lib/types"

export const PLAN_PRICE: Record<PlanId, number> = {
  free: 0,
  studio: 4990,
  vip: 9990,
}

export const PLAN_USD: Record<"studio" | "vip", number> = {
  studio: 5,
  vip: 10,
}

export function planCharge(plan: "studio" | "vip", currency: "CLP" | "USD") {
  if (currency === "USD") {
    const amount = PLAN_USD[plan]
    return { currency, amount, paypalValue: amount.toFixed(2) }
  }
  const amount = PLAN_PRICE[plan]
  return { currency: "CLP" as const, amount, paypalValue: String(amount) }
}

export const ACCENTS = ["#5cb89c", "#4abed1", "#e0b15a", "#e07a9a", "#c9d2d9"] as const

const DOC_LIMIT: Record<PlanId, number> = { free: 2, studio: Number.POSITIVE_INFINITY, vip: Number.POSITIVE_INFINITY }
const LIKE_LIMIT: Record<PlanId, number> = { free: 8, studio: Number.POSITIVE_INFINITY, vip: Number.POSITIVE_INFINITY }
const DEMO_LIMIT: Record<PlanId, number> = { free: 1, studio: 5, vip: Number.POSITIVE_INFINITY }

export const DEMO_BYTES = 5 * 1024 * 1024

export function demoSlotLimit(plan: PlanId): number {
  return DEMO_LIMIT[plan]
}

export function demoLimitMessage(plan: PlanId, count: number): string | null {
  if (count < DEMO_LIMIT[plan]) return null
  if (plan === "studio") return "Studio permite 5 demos de hasta 5 MB cada uno."
  if (plan === "vip") return null
  return "Free permite 1 demo de hasta 5 MB."
}

export function planAllows(plan: PlanId, feature: "likes" | "reports" | "chat" | "custom"): boolean {
  if (plan === "vip") return true
  if (plan === "studio") return feature !== "custom"
  return false
}

export function santiagoDay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

export function documentsToday(documents: Doc[], now = new Date()): number {
  const day = santiagoDay(now.toISOString())
  return documents.filter((doc) => !doc.sample && santiagoDay(doc.createdAt) === day).length
}

export function likesToday(stamps: string[], now = new Date()): number {
  const day = santiagoDay(now.toISOString())
  return stamps.filter((stamp) => santiagoDay(stamp) === day).length
}

export function documentLimitMessage(plan: PlanId, documents: Doc[], now = new Date()): string | null {
  if (documentsToday(documents, now) < DOC_LIMIT[plan]) return null
  return "Free permite 2 documentos nuevos por día. Studio y VIP los dejan sin tope."
}

export function likeLimitMessage(plan: PlanId, stamps: string[], now = new Date()): string | null {
  if (likesToday(stamps, now) < LIKE_LIMIT[plan]) return null
  return "Free permite 8 likes por día. Studio y VIP los dejan sin tope."
}
