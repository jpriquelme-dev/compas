import { docKindLabel, modeLabel } from "@/lib/docs"
import { withAlias } from "@/lib/identity"
import { formatCLP, formatDay, formatMoney, formatWhen } from "@/lib/format"
import type { Doc } from "@/lib/types"

export function documentLines(doc: Doc): string[] {
  const lines = ["Compás", docKindLabel(doc.kind), ""]
  if (doc.kind === "split") {
    lines.push(doc.song, doc.sheetDate ? formatDay(doc.sheetDate) : `Creado el ${formatWhen(doc.createdAt)}`, "")
    for (const party of doc.parties) {
      const signature = party.signedName ? ` · Firmado por ${party.signedName}` : ""
      lines.push(`${withAlias(party.name, party.alias || "")} · ${party.role} · ${party.percent}%${signature}`)
    }
  }
  if (doc.kind === "acuerdo") {
    lines.push(
      doc.title,
      `${withAlias(doc.client, doc.clientAlias || "")} encarga el trabajo. ${withAlias(doc.worker, doc.workerAlias || "")} lo realiza.`,
      `Modalidad: ${modeLabel(doc.mode)}.`,
    )
    if (doc.mode !== "porcentaje") lines.push(`Tarifa fija: ${formatCLP(doc.fee)}.`)
    if (doc.mode !== "fee") lines.push(`Porcentaje: ${doc.percent}% de ${doc.percentOf}.`)
    lines.push("", "Alcance", doc.scope, "", "Entrega", doc.deliverables, `Fecha de entrega: ${formatDay(doc.due)}.`)
  }
  if (doc.kind === "comprobante") {
    lines.push(
      doc.number,
      `Quien paga: ${withAlias(doc.payer, doc.payerAlias || "")}`,
      `Quien recibe: ${withAlias(doc.receiver, doc.receiverAlias || "")}`,
      `Monto: ${formatMoney(doc.amount, doc.currency)}`,
      `Moneda: ${doc.currency || "CLP"}`,
      `Concepto: ${doc.concept}`,
      `Medio: ${doc.method}`,
      `Fecha: ${formatDay(doc.date)}`,
    )
  }
  const files = doc.attachments ?? []
  if (files.length > 0) {
    lines.push("", "Adjuntos", ...files.map((file) => file.name))
  }
  return lines
}

export function documentText(doc: Doc): string {
  return documentLines(doc).join("\n")
}

export function fileSlug(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return slug || "documento"
}

export function whatsappHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export function mailHref(subject: string, text: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
}

export function smsHref(text: string): string {
  return `sms:?&body=${encodeURIComponent(text)}`
}
