import type { Decision, Status } from "@/lib/types"

export function todayISO(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  date.setDate(date.getDate() + days)
  return todayISO(date)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return iso
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d))
}

export function statusOf(decision: Decision, today = todayISO()): Status {
  if (decision.outcome) return "cerrada"
  if (!decision.signature) return "abierta"
  if (decision.signature.reviewOn <= today) return "para-revisar"
  return "firmada"
}

const RANK: Record<Status, number> = {
  "para-revisar": 0,
  abierta: 1,
  firmada: 2,
  cerrada: 3,
}

export function sortDecisions(decisions: Decision[], today = todayISO()): Decision[] {
  return decisions.slice().sort((a, b) => {
    const byStatus = RANK[statusOf(a, today)] - RANK[statusOf(b, today)]
    if (byStatus !== 0) return byStatus
    return b.createdAt.localeCompare(a.createdAt)
  })
}

export function optionLabel(decision: { options: { id: string; label: string }[] }, id: string | null): string {
  if (!id) return "Ninguna"
  return decision.options.find((option) => option.id === id)?.label ?? "Una opción que ya no está"
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}
