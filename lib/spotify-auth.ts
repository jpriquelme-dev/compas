import { createHash, timingSafeEqual } from "node:crypto"

export const SPOTIFY_STATE = "compas_spotify_state"
export const SPOTIFY_VERIFIER = "compas_spotify_verifier"
export const SPOTIFY_PROFILE = "compas_spotify_profile"
export const SPOTIFY_ERROR = "compas_spotify_error"

export function allowedOrigin(proto: string, host: string): string | null {
  const protocol = proto.split(",")[0]?.trim()
  const hostname = host.split(",")[0]?.trim()
  if ((protocol !== "https" && protocol !== "http") || !hostname || hostname.includes("/")) return null
  const name = hostname.split(":")[0]?.toLowerCase()
  const local = name === "localhost" || name === "127.0.0.1"
  const hosted = Boolean(name?.endsWith(".apps.grok.bot"))
  if (!local && !hosted) return null
  if (!local && protocol !== "https") return null
  return `${protocol}://${hostname}`
}

export function requestOrigin(request: Request): string | null {
  const url = new URL(request.url)
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host
  return allowedOrigin(proto, host)
}

export function readCookie(request: Request, name: string): string {
  const header = request.headers.get("cookie") || ""
  for (const part of header.split(/;\s*/)) {
    const index = part.indexOf("=")
    if (index === -1) continue
    if (part.slice(0, index) === name) return decodeURIComponent(part.slice(index + 1))
  }
  return ""
}

export function sameSecret(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length === 0 || a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function codeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url")
}

export type SpotifyProfile = { id: string; email: string; name: string }

export function encodeProfile(profile: SpotifyProfile): string {
  return Buffer.from(JSON.stringify(profile), "utf8").toString("base64url")
}

export function decodeProfile(value: string): SpotifyProfile | null {
  if (!value || value.length > 1500) return null
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as SpotifyProfile
    if (!parsed || typeof parsed.id !== "string" || typeof parsed.email !== "string" || typeof parsed.name !== "string") return null
    if (!/^[A-Za-z0-9]{2,64}$/.test(parsed.id)) return null
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parsed.email)) return null
    if (parsed.name.length < 1 || parsed.name.length > 80) return null
    return { id: parsed.id, email: parsed.email, name: parsed.name }
  } catch {
    return null
  }
}
