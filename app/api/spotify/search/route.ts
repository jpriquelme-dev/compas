import { isSpotifyId, safeCover, safePreview } from "@/lib/spotify"

type Hit = { n: number; t: number }

const hits = new Map<string, Hit>()
let token: { value: string; exp: number } | null = null

function allow(ip: string): boolean {
  const now = Date.now()
  const row = hits.get(ip)
  if (!row || now - row.t > 60_000) {
    hits.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= 12) return false
  row.n += 1
  return true
}

async function accessToken(id: string, secret: string): Promise<string | null> {
  if (token && token.exp > Date.now() + 15_000) return token.value
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  })
  if (!response.ok) return null
  const body = (await response.json()) as { access_token?: string; expires_in?: number }
  if (!body.access_token) return null
  token = { value: body.access_token, exp: Date.now() + (body.expires_in ?? 3600) * 1000 }
  return body.access_token
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? ""
  if (query.length < 2) {
    return Response.json({ mode: "manual" as const, tracks: [] })
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allow(ip)) {
    return Response.json({ error: "Demasiadas búsquedas. Espera un minuto." }, { status: 429 })
  }

  const id = process.env.SPOTIFY_CLIENT_ID
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  if (!id || !secret) {
    return Response.json({ mode: "manual" as const, tracks: [] })
  }

  try {
    const access = await accessToken(id, secret)
    if (!access) {
      return Response.json({ error: "Las credenciales de Spotify no sirven." }, { status: 502 })
    }
    const url = new URL("https://api.spotify.com/v1/search")
    url.searchParams.set("q", query)
    url.searchParams.set("type", "track")
    url.searchParams.set("limit", "8")
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${access}` },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!response.ok) {
      return Response.json({ error: "Spotify no respondió." }, { status: 502 })
    }
    const body = (await response.json()) as {
      tracks?: {
        items?: {
          id?: string
          name?: string
          preview_url?: string | null
          artists?: { name?: string }[]
          album?: { images?: { url?: string }[] }
          external_urls?: { spotify?: string }
        }[]
      }
    }
    const tracks = (body.tracks?.items ?? [])
      .map((item) => {
        const trackId = item.id ?? ""
        if (!isSpotifyId(trackId) || !item.name) return null
        const image = safeCover(item.album?.images?.[0]?.url || "")
        return {
          id: trackId,
          name: item.name,
          artists: (item.artists ?? []).map((artist) => artist.name).filter(Boolean).join(", "),
          url: item.external_urls?.spotify || `https://open.spotify.com/track/${trackId}`,
          image,
          preview: safePreview(item.preview_url || ""),
        }
      })
      .filter((item): item is { id: string; name: string; artists: string; url: string; image: string; preview: string } => item !== null)
    return Response.json({ mode: "live" as const, tracks })
  } catch {
    return Response.json({ error: "Spotify no respondió." }, { status: 502 })
  }
}
