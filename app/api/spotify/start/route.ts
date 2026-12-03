import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { SPOTIFY_STATE, SPOTIFY_VERIFIER, codeChallenge, requestOrigin } from "@/lib/spotify-auth"

const hits = new Map<string, { n: number; t: number }>()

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

export async function GET(request: Request) {
  const origin = requestOrigin(request)
  const back = origin ? new URL("/", origin) : null
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!origin || !back) return NextResponse.json({ error: "No pude armar el regreso de Spotify." }, { status: 400 })
  if (!allow(ip)) {
    back.searchParams.set("spotify", "espera")
    return NextResponse.redirect(back)
  }
  const clientId = process.env.SPOTIFY_CLIENT_ID
  if (!clientId) {
    back.searchParams.set("spotify", "off")
    return NextResponse.redirect(back)
  }
  const state = randomBytes(16).toString("hex")
  const verifier = randomBytes(32).toString("base64url")
  const authorize = new URL("https://accounts.spotify.com/authorize")
  authorize.searchParams.set("response_type", "code")
  authorize.searchParams.set("client_id", clientId)
  authorize.searchParams.set("redirect_uri", `${origin}/api/spotify/callback`)
  authorize.searchParams.set("scope", "user-read-email user-read-private")
  authorize.searchParams.set("state", state)
  authorize.searchParams.set("code_challenge_method", "S256")
  authorize.searchParams.set("code_challenge", codeChallenge(verifier))
  const response = NextResponse.redirect(authorize)
  const secure = origin.startsWith("https:")
  response.cookies.set(SPOTIFY_STATE, state, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 })
  response.cookies.set(SPOTIFY_VERIFIER, verifier, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 600 })
  return response
}
