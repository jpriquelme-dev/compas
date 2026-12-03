import type { SpotifyKind } from "@/lib/types"

const KINDS = new Set<SpotifyKind>(["track", "album", "artist", "playlist"])
const ID = /^[A-Za-z0-9]{10,32}$/

export type SpotifyRef = { kind: SpotifyKind; id: string }

export function parseSpotify(input: string): SpotifyRef | null {
  const trimmed = input.trim()
  const match = trimmed.match(
    /(?:open\.spotify\.com\/(?:intl-[a-z]{2}\/)?|spotify:)(track|album|artist|playlist)[/:]([A-Za-z0-9]+)/i,
  )
  if (!match) return null
  const kind = match[1].toLowerCase()
  const id = match[2]
  if (!KINDS.has(kind as SpotifyKind) || !ID.test(id)) return null
  return { kind: kind as SpotifyKind, id }
}

export function spotifyUrl(ref: SpotifyRef): string {
  return `https://open.spotify.com/${ref.kind}/${ref.id}`
}

export function embedSrc(ref: SpotifyRef): string {
  return `https://open.spotify.com/embed/${ref.kind}/${ref.id}?utm_source=generator`
}

export function embedHeight(kind: SpotifyKind): number {
  return kind === "track" ? 152 : 352
}

export function isSpotifyId(id: string): boolean {
  return ID.test(id)
}

export function safeCover(value: unknown): string {
  if (typeof value !== "string") return ""
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    if (url.protocol !== "https:") return ""
    if (!host.endsWith(".spotifycdn.com") && host !== "i.scdn.co") return ""
    return url.toString()
  } catch {
    return ""
  }
}

export function safePreview(value: unknown): string {
  if (typeof value !== "string") return ""
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" || url.hostname !== "p.scdn.co" || !url.pathname.startsWith("/mp3-preview/")) return ""
    return url.toString()
  } catch {
    return ""
  }
}
