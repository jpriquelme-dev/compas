import { createHash, timingSafeEqual } from "node:crypto"

export const SPOTIFY_STATE = "compas_spotify_state"
export const SPOTIFY_VERIFIER = "compas_spotify_verifier"
export const SPOTIFY_PROFILE = "compas_spotify_profile"
export const SPOTIFY_ERROR = "compas_spotify_error"

const PUBLIC_APP = "https://compas.apps.grok.bot"

export function allowedOrigin(proto: string, host: string): string | null {
  const protocol = proto.split(",")[0]?.trim().toLowerCase()
  let localOrigin: string | null = null
  for (const item of host.split(",")) {
    const hostname = item.trim()
    if (!hostname || hostname.includes("/")) continue
    const name = hostname.replace(/:\d+$/, "").toLowerCase()
    const local = name === "localhost" || name === "127.0.0.1"
    if (local) {
      if ((protocol === "http" || protocol === "https") && !localOrigin) localOrigin = `${protocol}://${hostname}`
      continue
    }
    if (name.endsWith(".apps.grok.bot")) return `https://${name}`
  }
  return localOrigin
}

function configuredOrigin(): string {
  const value = process.env.COMPAS_APP_URL || ""
  try {
    const url = new URL(value)
    if (url.protocol === "https:" && url.hostname.endsWith(".apps.grok.bot")) return url.origin
  } catch {
    // The public address below is the one Spotify already has registered.
  }
  return PUBLIC_APP
}

export function requestOrigin(request: Request): string | null {
  const url = new URL(request.url)
  const forwarded = request.headers.get("forwarded") || ""
  const forwardedHosts = [...forwarded.matchAll(/host="?([^";,\s]+)"?/gi)].map((match) => match[1])
  const proto = request.headers.get("x-forwarded-proto") || request.headers.get("x-forwarded-protocol") || url.protocol.replace(":", "")
  const host = [request.headers.get("x-forwarded-host"), request.headers.get("x-original-host"), request.headers.get("host"), url.host, ...forwardedHosts]
    .filter(Boolean)
    .join(",")
  return allowedOrigin(proto, host) || configuredOrigin()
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
