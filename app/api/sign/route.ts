import { sql } from "@/lib/db"

export async function GET(request: Request) {
  const docId = new URL(request.url).searchParams.get("doc") || ""
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(docId)) return Response.json({ signatures: [] })
  const rows = await sql<{ signer_email: string; signed_name: string | null; signed_at: string | null }>(
    "select signer_email, signed_name, signed_at from sign_requests where doc_id = $1 and signed_name is not null",
    [docId],
  )
  return Response.json({
    signatures: rows.map((row) => ({ email: row.signer_email, signedName: row.signed_name, signedAt: row.signed_at })),
  })
}
