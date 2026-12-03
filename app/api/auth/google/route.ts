const hits = new Map<string, { n: number; t: number }>()

function allow(ip: string): boolean {
  const now = Date.now()
  const row = hits.get(ip)
  if (!row || now - row.t > 60_000) {
    hits.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= 20) return false
  row.n += 1
  return true
}

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID || ""
  return Response.json({ clientId: clientId || null })
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allow(ip)) return Response.json({ error: "Demasiados intentos. Espera un minuto." }, { status: 429 })
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) return Response.json({ error: "Google no está conectado en este despliegue." }, { status: 503 })

  let credential = ""
  try {
    const body = (await request.json()) as { credential?: string }
    credential = body.credential || ""
  } catch {
    return Response.json({ error: "No pude leer la respuesta de Google." }, { status: 400 })
  }
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential) || credential.length > 4000) {
    return Response.json({ error: "La credencial de Google no sirve." }, { status: 400 })
  }

  try {
    const url = new URL("https://oauth2.googleapis.com/tokeninfo")
    url.searchParams.set("id_token", credential)
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" })
    if (!response.ok) return Response.json({ error: "Google no reconoció esa cuenta." }, { status: 401 })
    const token = (await response.json()) as {
      aud?: string
      email?: string
      email_verified?: string | boolean
      name?: string
      given_name?: string
      family_name?: string
      sub?: string
    }
    const verified = token.email_verified === true || token.email_verified === "true"
    if (token.aud !== clientId || !verified || !token.email || !token.sub) {
      return Response.json({ error: "Esa cuenta de Google no corresponde a esta app." }, { status: 401 })
    }
    return Response.json({
      sub: token.sub,
      email: token.email,
      name: token.name || token.email,
      givenName: token.given_name || "",
      familyName: token.family_name || "",
    })
  } catch {
    return Response.json({ error: "Google no respondió." }, { status: 502 })
  }
}
