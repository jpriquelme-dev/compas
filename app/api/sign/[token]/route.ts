import { sql } from "@/lib/db"
import { requirePerson } from "@/lib/viewer"
import type { PersonIdentity } from "../../../../cursor/identity"

type Row = {
  token: string
  title: string
  body: string
  signer_name: string
  signer_email: string
  role_label: string
  owner_email: string
  owner_sub: string
  signed_name: string | null
  signed_at: string | null
}

function allowed(row: Row, identity: PersonIdentity): boolean {
  const email = identity.email.trim().toLowerCase()
  return row.owner_sub === identity.sub || (!!email && (email === row.signer_email || email === row.owner_email))
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const { token } = await context.params
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(token)) return Response.json({ error: "Ese enlace no sirve." }, { status: 400 })
  const rows = await sql<Row>(
    "select token, title, body, signer_name, signer_email, role_label, owner_email, owner_sub, signed_name, signed_at from sign_requests where token = $1",
    [token],
  )
  const row = rows[0]
  if (!row || !allowed(row, identity)) return Response.json({ error: "Ese enlace no está." }, { status: 404 })
  return Response.json(
    {
      title: row.title,
      body: row.body,
      signerName: row.signer_name,
      role: row.role_label,
      signedName: row.signed_name,
      signedAt: row.signed_at,
    },
    { headers: { "cache-control": "private, no-store" } },
  )
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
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
  const rows = await sql<Row>(
    "select signer_email, owner_email, owner_sub, signed_name from sign_requests where token = $1",
    [token],
  )
  const row = rows[0]
  if (!row || !allowed(row as Row, identity)) return Response.json({ error: "Ese enlace no está." }, { status: 404 })
  if (row.signed_name) return Response.json({ error: "Esta firma ya quedó anotada." }, { status: 409 })
  await sql("update sign_requests set signed_name = $2, signed_at = now() where token = $1 and owner_sub = $3", [
    token,
    name,
    row.owner_sub,
  ])
  return Response.json({ ok: true, signedName: name }, { headers: { "cache-control": "private, no-store" } })
}
