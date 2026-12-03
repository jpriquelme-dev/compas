import { sql } from "@/lib/db"

type Row = {
  token: string
  title: string
  body: string
  signer_name: string
  role_label: string
  signed_name: string | null
  signed_at: string | null
}

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) return Response.json({ error: "Ese enlace no sirve." }, { status: 400 })
  const rows = await sql<Row>(
    "select token, title, body, signer_name, role_label, signed_name, signed_at from sign_requests where token = $1",
    [token],
  )
  const row = rows[0]
  if (!row) return Response.json({ error: "Ese enlace no está." }, { status: 404 })
  return Response.json({
    title: row.title,
    body: row.body,
    signerName: row.signer_name,
    role: row.role_label,
    signedName: row.signed_name,
    signedAt: row.signed_at,
  })
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) return Response.json({ error: "Ese enlace no sirve." }, { status: 400 })
  let name = ""
  try {
    const body = (await request.json()) as { name?: string }
    name = (body.name || "").trim().slice(0, 80)
  } catch {
    return Response.json({ error: "No pude leer la firma." }, { status: 400 })
  }
  if (name.length < 2) return Response.json({ error: "Escribe el nombre con el que firmas." }, { status: 400 })
  const rows = await sql<Row>("select signed_name from sign_requests where token = $1", [token])
  if (!rows[0]) return Response.json({ error: "Ese enlace no está." }, { status: 404 })
  if (rows[0].signed_name) return Response.json({ error: "Esta firma ya quedó anotada." }, { status: 409 })
  await sql("update sign_requests set signed_name = $2, signed_at = now() where token = $1", [token, name])
  return Response.json({ ok: true, signedName: name })
}
