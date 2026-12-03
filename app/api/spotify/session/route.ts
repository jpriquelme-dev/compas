import { NextResponse } from "next/server"
import { SPOTIFY_ERROR, SPOTIFY_PROFILE, decodeProfile, readCookie, requestOrigin } from "@/lib/spotify-auth"

const MESSAGES: Record<string, string> = {
  off: "Spotify se activa cuando la app tiene su cliente OAuth.",
  denied: "Spotify no autorizó la entrada.",
  state: "La entrada de Spotify no coincide. Inténtalo otra vez.",
  token: "Spotify no entregó la sesión.",
  profile: "Spotify no devolvió el perfil.",
  espera: "Demasiados intentos. Espera un minuto.",
}

export async function GET(request: Request) {
  const origin = requestOrigin(request)
  const encoded = readCookie(request, SPOTIFY_PROFILE)
  const errorCode = readCookie(request, SPOTIFY_ERROR)
  const profile = decodeProfile(encoded)
  const response = NextResponse.json({
    enabled: Boolean(process.env.SPOTIFY_CLIENT_ID),
    redirect: origin ? `${origin}/api/spotify/callback` : null,
    profile,
    error: profile ? null : MESSAGES[errorCode] || null,
  })
  const secure = origin?.startsWith("https:") ?? false
  if (encoded) response.cookies.set(SPOTIFY_PROFILE, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 })
  if (errorCode) response.cookies.set(SPOTIFY_ERROR, "", { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 0 })
  return response
}
