import { sql } from "@/lib/db"
import { requirePerson } from "@/lib/viewer"

export async function GET(request: Request) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const docId = new URL(request.url).searchParams.get("doc") || ""
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(docId)) {
    return Response.json({ signatures: [] }, { headers: { "cache-control": "private, no-store" } })
  }
  const rows = await sql<{ signer_email: string; signed_name: string | null; signed_at: string | null }>(
    "select signer_email, signed_name, signed_at from sign_requests where doc_id = $1 and owner_sub = $2 and signed_name is not null",
    [docId, identity.sub],
  )
  return Response.json(
    {
      signatures: rows.map((row) => ({ email: row.signer_email, signedName: row.signed_name, signedAt: row.signed_at })),
    },
    { headers: { "cache-control": "private, no-store" } },
  )
}
