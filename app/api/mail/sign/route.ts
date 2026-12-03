import { randomBytes } from "node:crypto"
import { sql } from "@/lib/db"
import { appOrigin, deliverMail } from "@/lib/mail"
import { cleanEmail } from "@/lib/recipients"
import { requirePerson } from "@/lib/viewer"

const hits = new Map<string, { n: number; t: number }>()

function allow(ip: string): boolean {
  const now = Date.now()
  const row = hits.get(ip)
  if (!row || now - row.t > 60_000) {
    hits.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= 8) return false
  row.n += 1
  return true
}

export async function POST(request: Request) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allow(ip)) return Response.json({ error: "Demasiados avisos. Espera un minuto." }, { status: 429 })
  let docId = ""
  let title = ""
  let body = ""
  let signerName = ""
  let signerEmail = ""
  let role = ""
  const ownerEmail = identity.email.trim().toLowerCase()
  try {
    const input = (await request.json()) as {
      docId?: string
      title?: string
      body?: string
      signerName?: string
      signerEmail?: string
      role?: string
      ownerEmail?: string
    }
    docId = (input.docId || "").trim().slice(0, 80)
    title = (input.title || "").trim().slice(0, 120)
    body = (input.body || "").trim().slice(0, 4000)
    signerName = (input.signerName || "").trim().slice(0, 80)
    signerEmail = cleanEmail(input.signerEmail || "")
    role = (input.role || "Parte").trim().slice(0, 40)
  } catch {
    return Response.json({ error: "No pude leer el pedido de firma." }, { status: 400 })
  }
  if (!docId || !title || !signerEmail || signerName.length < 2) {
    return Response.json({ error: "Falta el correo o el nombre de quien firma." }, { status: 400 })
  }
  const token = randomBytes(24).toString("base64url")
  await sql(
    `insert into sign_requests (token, doc_id, signer_email, signer_name, role_label, owner_email, owner_sub, title, body)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [token, docId, signerEmail, signerName, role, ownerEmail, identity.sub, title, body || title],
  )
  const link = `${appOrigin()}/firmar/${token}`
  const text = `Hola ${signerName}.\n\nTienes que firmar «${title}» en Compás.\n\nAbre este enlace:\n${link}\n`
  const status = await deliverMail(signerEmail, `Firma ${title}`, text)
  return Response.json({
    sent: status === "enviado",
    href: `/firmar/${token}`,
    notice: {
      title: `Firma de ${title}`,
      body: status === "enviado" ? `Le escribimos a ${signerEmail}.` : `El correo a ${signerEmail} queda en espera. Enlace: ${link}`,
      href: `/firmar/${token}`,
    },
  })
}
