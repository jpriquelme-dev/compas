import { clearDemoFiles } from "@/lib/demos"
import { splitPersonName } from "@/lib/identity"
import { passwordIssues } from "@/lib/password"
import { bindAccount, getSnapshot, saveProfile } from "@/lib/store"

const ACCOUNTS_KEY = "compas.accounts.v1"
const SESSION_KEY = "compas.session.v1"

export type Account = {
  id: string
  name: string
  email: string
  passwordHash: string
  googleSub?: string
  spotifyId?: string
  needsProfile?: boolean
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
    const accounts = parsed.filter((account) => account && typeof account.email === "string" && typeof account.passwordHash === "string")
    const kept = accounts.filter((account) => account.id !== "demo-studio" && account.email.toLowerCase() !== "demo@compas.studio")
    if (kept.length !== accounts.length) {
      writeAccounts(kept)
      localStorage.removeItem("compas.workspace.demo-studio")
      if (localStorage.getItem(SESSION_KEY) === "demo-studio") localStorage.removeItem(SESSION_KEY)
    }
    return kept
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

function ssoAccount(account: Account): boolean {
  return account.passwordHash.startsWith("google:") || account.passwordHash.startsWith("spotify:")
}

function dropLinkedSsoAccounts() {
  if (localStorage.getItem("compas.sso-reset.v1")) return
  const accounts = readAccounts()
  const drop = accounts.filter(ssoAccount)
  if (drop.length > 0) {
    writeAccounts(accounts.filter((account) => !drop.some((item) => item.id === account.id)))
    const sessionId = localStorage.getItem(SESSION_KEY)
    for (const account of drop) {
      localStorage.removeItem(`compas.workspace.${account.id}`)
      if (sessionId === account.id) localStorage.removeItem(SESSION_KEY)
      void clearDemoFiles(account.id)
    }
  }
  localStorage.setItem("compas.sso-reset.v1", "1")
}

if (typeof window !== "undefined") {
  dropLinkedSsoAccounts()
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

export async function registerAccount(
  name: string,
  email: string,
  emailAgain: string,
  password: string,
  passwordAgain: string,
): Promise<string | null> {
  const cleanName = name.trim()
  const cleanEmail = email.trim().toLowerCase()
  if (cleanName.length < 2) return "Pon tu nombre."
  if (!validEmail(cleanEmail)) return "Ese correo no sirve."
  if (cleanEmail !== emailAgain.trim().toLowerCase()) return "Los correos no coinciden."
  if (password !== passwordAgain) return "Las contraseñas no coinciden."
  const issues = passwordIssues(password)
  if (issues.length > 0) return `La contraseña necesita: ${issues.join(" ")}`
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

export async function resetPassword(email: string, password: string, passwordAgain: string): Promise<string | null> {
  const cleanEmail = email.trim().toLowerCase()
  if (!validEmail(cleanEmail)) return "Ese correo no sirve."
  if (password !== passwordAgain) return "Las contraseñas no coinciden."
  const issues = passwordIssues(password)
  if (issues.length > 0) return `La contraseña necesita: ${issues.join(" ")}`
  const accounts = readAccounts()
  const account = accounts.find((item) => item.email === cleanEmail)
  if (!account) return "No hay una cuenta con ese correo en este navegador."
  account.passwordHash = await hashPassword(cleanEmail, password)
  writeAccounts(accounts)
  publish(account)
  return null
}

export async function loginWithGoogle(profile: { sub: string; email: string; name: string; givenName?: string; familyName?: string }): Promise<string | null> {
  const email = profile.email.trim().toLowerCase()
  if (!validEmail(email) || profile.sub.length < 4) return "Google no devolvió una cuenta usable."
  const accounts = readAccounts()
  let account = accounts.find((item) => item.googleSub === profile.sub || item.email === email)
  if (!account) {
    account = {
      id: crypto.randomUUID(),
      name: profile.name.trim() || email,
      email,
      passwordHash: `google:${profile.sub}`,
      googleSub: profile.sub,
      needsProfile: true,
    }
    const legacy = localStorage.getItem("compas.v1")
    const workspaceKey = `compas.workspace.${account.id}`
    if (legacy && !localStorage.getItem(workspaceKey)) localStorage.setItem(workspaceKey, legacy)
    writeAccounts([...accounts, account])
  } else if (!account.googleSub) {
    account.googleSub = profile.sub
    writeAccounts(accounts)
  }
  publish(account)
  if (account.needsProfile) seedExternalName(profile.name, profile.givenName, profile.familyName)
  return null
}

function fuller(primary: string, fallback: string): string {
  const first = primary.trim()
  const second = fallback.trim()
  if (!first) return second
  if (!second) return first
  return first.length >= second.length ? first : second
}

function seedExternalName(value: string, givenName = "", familyName = "") {
  const current = getSnapshot().profile
  if (current.onboarded) return
  const parts = splitPersonName(value)
  const firstName = givenName.trim() || fuller(parts.firstName, current.firstName)
  const lastName = familyName.trim() || fuller(parts.lastName, current.lastName)
  saveProfile({
    ...current,
    firstName,
    lastName,
    name: `${firstName} ${lastName}`.trim() || value.trim(),
    onboarded: false,
  })
}

export async function loginWithSpotify(profile: { id: string; email: string; name: string }): Promise<string | null> {
  const email = profile.email.trim().toLowerCase()
  if (!/^[A-Za-z0-9]{2,64}$/.test(profile.id) || !validEmail(email)) return "Spotify no devolvió una cuenta usable."
  const accounts = readAccounts()
  let account = accounts.find((item) => item.spotifyId === profile.id || item.email === email)
  if (!account) {
    account = {
      id: crypto.randomUUID(),
      name: profile.name.trim() || email,
      email,
      passwordHash: `spotify:${profile.id}`,
      spotifyId: profile.id,
      needsProfile: true,
    }
    const legacy = localStorage.getItem("compas.v1")
    const workspaceKey = `compas.workspace.${account.id}`
    if (legacy && !localStorage.getItem(workspaceKey)) localStorage.setItem(workspaceKey, legacy)
    writeAccounts([...accounts, account])
  } else if (!account.spotifyId) {
    account.spotifyId = profile.id
    writeAccounts(accounts)
  }
  publish(account)
  if (account.needsProfile) seedExternalName(profile.name)
  return null
}

export function finishExternalSignup(name: string) {
  const current = authSnapshot.account
  if (!current) return
  const accounts = readAccounts()
  const account = accounts.find((item) => item.id === current.id)
  if (!account) return
  account.needsProfile = false
  account.name = name.trim() || account.name
  writeAccounts(accounts)
  publish(account)
}

export function deleteCurrentAccount() {
  const current = authSnapshot.account
  if (!current) return
  writeAccounts(readAccounts().filter((account) => account.id !== current.id))
  localStorage.removeItem(`compas.workspace.${current.id}`)
  void clearDemoFiles(current.id)
  publish(null)
}

export function logoutAccount() {
  publish(null)
}
