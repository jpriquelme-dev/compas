import { bindAccount, getSnapshot, saveProfile } from "@/lib/store"

const ACCOUNTS_KEY = "compas.accounts.v1"
const SESSION_KEY = "compas.session.v1"

export type Account = {
  id: string
  name: string
  email: string
  passwordHash: string
}

export type AuthSnapshot = {
  ready: boolean
  account: Account | null
}

const serverAuth: AuthSnapshot = { ready: false, account: null }
let authSnapshot: AuthSnapshot = serverAuth
const listeners = new Set<() => void>()

function emit(next: AuthSnapshot) {
  authSnapshot = next
  for (const listener of listeners) listener()
}

export async function hashPassword(email: string, password: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${email.trim().toLowerCase()}\n${password}`)
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("")
}

function readAccounts(): Account[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]") as Account[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((account) => account && typeof account.email === "string" && typeof account.passwordHash === "string")
  } catch {
    return []
  }
}

function writeAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

function publish(account: Account | null) {
  if (account) localStorage.setItem(SESSION_KEY, account.id)
  else localStorage.removeItem(SESSION_KEY)
  bindAccount(account?.id ?? null)
  emit({ ready: true, account })
}

if (typeof window !== "undefined") {
  const accounts = readAccounts()
  const sessionId = localStorage.getItem(SESSION_KEY)
  const account = accounts.find((item) => item.id === sessionId) ?? null
  authSnapshot = { ready: true, account }
  bindAccount(account?.id ?? null)
}

export function getAuthSnapshot(): AuthSnapshot {
  return authSnapshot
}

export function getAuthServerSnapshot(): AuthSnapshot {
  return serverAuth
}

export function subscribeAuth(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export async function registerAccount(name: string, email: string, password: string): Promise<string | null> {
  const cleanName = name.trim()
  const cleanEmail = email.trim().toLowerCase()
  if (cleanName.length < 2) return "Pon tu nombre."
  if (!validEmail(cleanEmail)) return "Ese correo no sirve."
  if (password.length < 6) return "La contraseña necesita al menos 6 caracteres."
  const accounts = readAccounts()
  if (accounts.some((account) => account.email === cleanEmail)) return "Ya existe una cuenta con ese correo en este navegador."
  const account: Account = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    passwordHash: await hashPassword(cleanEmail, password),
  }
  const legacy = localStorage.getItem("compas.v1")
  const workspaceKey = `compas.workspace.${account.id}`
  if (legacy && !localStorage.getItem(workspaceKey)) localStorage.setItem(workspaceKey, legacy)
  writeAccounts([...accounts, account])
  publish(account)
  const profile = getSnapshot().profile
  if (!profile.name) saveProfile({ ...profile, name: cleanName })
  return null
}

export async function loginAccount(email: string, password: string): Promise<string | null> {
  const cleanEmail = email.trim().toLowerCase()
  const account = readAccounts().find((item) => item.email === cleanEmail)
  if (!account) return "No hay una cuenta con ese correo en este navegador."
  const hash = await hashPassword(cleanEmail, password)
  if (hash !== account.passwordHash) return "La contraseña no coincide."
  publish(account)
  return null
}

export function logoutAccount() {
  publish(null)
}
