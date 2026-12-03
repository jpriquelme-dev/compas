export type Notice = {
  id: string
  title: string
  body: string
  href: string
  createdAt: string
  read: boolean
}

const KEY = "compas.notices.v1"
const listeners = new Set<() => void>()
const EMPTY: Notice[] = []
let cache: Notice[] | null = null

function read(): Notice[] {
  if (cache) return cache
  if (typeof localStorage === "undefined") return EMPTY
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]") as Notice[]
    cache = Array.isArray(parsed) ? parsed.slice(0, 40) : EMPTY
  } catch {
    cache = EMPTY
  }
  return cache
}

export function getServerNotices(): Notice[] {
  return EMPTY
}

function write(next: Notice[]) {
  cache = next.slice(0, 40)
  localStorage.setItem(KEY, JSON.stringify(cache))
  for (const listener of listeners) listener()
}

export function getNotices(): Notice[] {
  return read()
}

export function subscribeNotices(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function pushNotice(notice: { title: string; body: string; href: string }) {
  write([
    { id: crypto.randomUUID(), createdAt: new Date().toISOString(), read: false, ...notice },
    ...read(),
  ])
}

export function markNoticesRead() {
  write(read().map((notice) => ({ ...notice, read: true })))
}
