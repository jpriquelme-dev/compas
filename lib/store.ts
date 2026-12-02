import type { Decision } from "@/lib/types"

export type StoreSnapshot = {
  decisions: Decision[]
  ready: boolean
  loadError: string | null
}

const KEY = "quorum.decisions.v1"

const serverSnapshot: StoreSnapshot = {
  decisions: [],
  ready: false,
  loadError: null,
}

let snapshot: StoreSnapshot = serverSnapshot
const listeners = new Set<() => void>()

if (typeof window !== "undefined") {
  snapshot = read()
}

function emit() {
  for (const listener of listeners) listener()
}

function read(): StoreSnapshot {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return { decisions: [], ready: true, loadError: null }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return {
        decisions: [],
        ready: true,
        loadError: "El archivo local de decisiones no tiene el formato esperado.",
      }
    }
    const decisions = parsed.filter(isDecision)
    const dropped = parsed.length - decisions.length
    return {
      decisions,
      ready: true,
      loadError: dropped > 0 ? "Dejé fuera un registro que no pude leer." : null,
    }
  } catch {
    return {
      decisions: [],
      ready: true,
      loadError: "No pude leer las decisiones guardadas en este navegador.",
    }
  }
}

function persist(next: StoreSnapshot) {
  snapshot = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next.decisions))
    if (snapshot.loadError?.startsWith("No pude guardar")) {
      snapshot = { ...snapshot, loadError: null }
    }
  } catch {
    snapshot = {
      ...next,
      loadError: "No pude guardar. Este navegador bloqueó el almacenamiento o está lleno.",
    }
  }
  emit()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot(): StoreSnapshot {
  return snapshot
}

export function getServerSnapshot(): StoreSnapshot {
  return serverSnapshot
}

export function upsertDecision(decision: Decision) {
  const current = getSnapshot()
  const exists = current.decisions.some((item) => item.id === decision.id)
  const decisions = exists
    ? current.decisions.map((item) => (item.id === decision.id ? decision : item))
    : [decision, ...current.decisions]
  persist({ decisions, ready: true, loadError: current.loadError })
}

export function deleteDecision(id: string) {
  const current = getSnapshot()
  persist({
    decisions: current.decisions.filter((item) => item.id !== id),
    ready: true,
    loadError: current.loadError,
  })
}

export function clearDecisions() {
  persist({ decisions: [], ready: true, loadError: null })
}

function isDecision(value: unknown): value is Decision {
  if (!value || typeof value !== "object") return false
  const decision = value as Partial<Decision>
  return typeof decision.id === "string" && typeof decision.title === "string" && Array.isArray(decision.options)
}
