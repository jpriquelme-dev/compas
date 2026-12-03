import { randomBytes } from "node:crypto"
import { sql } from "@/lib/db"
import { formatDay } from "@/lib/format"
import { appOrigin, deliverMail } from "@/lib/mail"
import { cleanEmail, obraRecipients } from "@/lib/recipients"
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
  let song = ""
  let date = ""
  let docId = ""
  const ownerEmail = identity.email.trim().toLowerCase()
  let people: { name: string; email: string; role: string }[] = []
  try {
    const body = (await request.json()) as {
      song?: string
      date?: string
      docId?: string
      ownerEmail?: string
      people?: { name?: string; email?: string; role?: string }[]
    }
    song = (body.song || "").trim().slice(0, 120)
    date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || "") ? body.date || "" : ""
    docId = (body.docId || "").trim().slice(0, 80)
    people = (body.people || []).slice(0, 12).map((person) => ({
      name: (person.name || "").trim().slice(0, 80),
      email: person.email || "",
      role: (person.role || "Parte").trim().slice(0, 40),
    }))
  } catch {
    return Response.json({ error: "No pude leer el aviso." }, { status: 400 })
  }
  if (!song || !docId) return Response.json({ error: "Falta la obra." }, { status: 400 })
  const recipients = obraRecipients(people, ownerEmail)
  const origin = appOrigin()
  const notices: { title: string; body: string; href: string }[] = []
  for (const person of recipients) {
    const role = people.find((item) => cleanEmail(item.email) === person.email)?.role || "Parte"
    const token = randomBytes(24).toString("base64url")
    const paper = [`Splitsheet`, song, date ? formatDay(date) : "", `${person.name} · ${role}`].filter(Boolean).join("\n")
    await sql(
      `insert into sign_requests (token, doc_id, signer_email, signer_name, role_label, owner_email, owner_sub, title, body)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [token, docId, person.email, person.name, role, ownerEmail, identity.sub, song, paper],
    )
    const link = `${origin}/firmar/${token}`
    const text = `Hola ${person.name}.\n\nSe agregó la obra ${song} en Compás.\nFecha: ${date ? formatDay(date) : "sin fecha"}.\n\nPara firmar el reparto, abre este enlace:\n${link}\n`
    const status = await deliverMail(person.email, `Firma la obra ${song}`, text)
    notices.push({
      title: `Obra ${song}`,
      body: status === "enviado" ? `Le escribimos a ${person.email} con el enlace de firma.` : `El correo a ${person.email} queda en espera. Enlace: ${link}`,
      href: `/firmar/${token}`,
    })
  }
  if (notices.length === 0) {
    notices.push({ title: `Obra ${song}`, body: "La obra quedó guardada. Agrega el correo de quien debe firmar para enviarle el enlace.", href: `/documentos/${docId}` })
  }
  return Response.json({ notices })
}
