import { NextResponse } from "next/server"
import {
  SPOTIFY_ERROR,
  SPOTIFY_PROFILE,
  SPOTIFY_STATE,
  SPOTIFY_VERIFIER,
  encodeProfile,
  readCookie,
  requestOrigin,
  sameSecret,
} from "@/lib/spotify-auth"

function finish(origin: string, code: string, profile?: string) {
  const back = new URL("/", origin)
  const response = NextResponse.redirect(back)
  const secure = origin.startsWith("https:")
  response.cookies.set(SPOTIFY_STATE, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 })
  response.cookies.set(SPOTIFY_VERIFIER, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 })
  if (profile) {
    response.cookies.set(SPOTIFY_PROFILE, profile, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 120 })
  } else {
    response.cookies.set(SPOTIFY_ERROR, code, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 120 })
  }
  return response
}

export async function GET(request: Request) {
  const origin = requestOrigin(request)
  if (!origin) return NextResponse.json({ error: "No pude cerrar la entrada de Spotify." }, { status: 400 })
  const url = new URL(request.url)
  const clientId = process.env.SPOTIFY_CLIENT_ID
  const secret = process.env.SPOTIFY_CLIENT_SECRET
  if (!clientId) return finish(origin, "off")
  if (url.searchParams.get("error")) return finish(origin, "denied")
  const code = url.searchParams.get("code") || ""
  const state = url.searchParams.get("state") || ""
  const expected = readCookie(request, SPOTIFY_STATE)
  const verifier = readCookie(request, SPOTIFY_VERIFIER)
  if (!/^[A-Za-z0-9_-]{8,256}$/.test(code) || !sameSecret(state, expected) || verifier.length < 32) {
    return finish(origin, "state")
  }
  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: `${origin}/api/spotify/callback`,
      client_id: clientId,
      code_verifier: verifier,
    })
    const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" }
    if (secret) headers.Authorization = `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}`
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!tokenResponse.ok) return finish(origin, "token")
    const token = (await tokenResponse.json()) as { access_token?: string }
    if (!token.access_token) return finish(origin, "token")
    const meResponse = await fetch("https://api.spotify.com/v1/me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!meResponse.ok) return finish(origin, "profile")
    const me = (await meResponse.json()) as { id?: string; email?: string; display_name?: string }
    if (!me.id || !/^[A-Za-z0-9]{2,64}$/.test(me.id)) return finish(origin, "profile")
    const email = me.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(me.email) ? me.email.toLowerCase() : `spotify.${me.id}@accounts.local`
    const name = (me.display_name || email).trim().slice(0, 80)
    return finish(origin, "ok", encodeProfile({ id: me.id, email, name }))
  } catch {
    return finish(origin, "token")
  }
}
