import type { AcuerdoDoc, Doc, PayMode, ReceiptDoc, SplitDoc, SplitParty } from "@/lib/types"

export const PARTY_ROLES = ["Composición", "Letra", "Producción", "Master", "Intérprete", "Mezcla"] as const

export const PAY_METHODS = ["Transferencia", "Efectivo", "PayPal", "Western Union"] as const

export function sumPercent(values: number[]): number {
  return Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100
}

export function equalSplit(count: number): number[] {
  if (count <= 0) return []
  const base = Math.floor((100 / count) * 100) / 100
  const parts = Array.from({ length: count }, () => base)
  let used = sumPercent(parts)
  let index = 0
  while (used < 100 - 0.001 && index < count * 100) {
    const at = index % count
    parts[at] = Math.round((parts[at] + 0.01) * 100) / 100
    used = sumPercent(parts)
    index += 1
  }
  return parts
}

export function validateSplit(song: string, parties: Pick<SplitParty, "name" | "percent">[]): string[] {
  const errors: string[] = []
  if (song.trim().length < 2) errors.push("Pon el nombre de la obra.")
  if (parties.length < 2) errors.push("Un splitsheet necesita al menos dos partes.")
  if (parties.some((party) => party.name.trim().length < 2)) errors.push("Cada parte necesita un nombre.")
  if (parties.some((party) => party.percent < 0 || party.percent > 100)) {
    errors.push("Cada porcentaje va entre 0 y 100.")
  }
  if (sumPercent(parties.map((party) => party.percent)) !== 100) {
    errors.push("Los porcentajes tienen que sumar 100.")
  }
  return errors
}

export function validateAcuerdo(input: {
  title: string
  client: string
  worker: string
  mode: PayMode
  fee: number
  percent: number
  percentOf: string
  scope: string
  deliverables: string
  due: string
}): string[] {
  const errors: string[] = []
  if (input.title.trim().length < 2) errors.push("Pon el nombre del encargo.")
  if (input.client.trim().length < 2) errors.push("Falta quien encarga el trabajo.")
  if (input.worker.trim().length < 2) errors.push("Falta quien hace el trabajo.")
  if (input.scope.trim().length < 10) errors.push("Describe el alcance en una frase.")
  if (input.deliverables.trim().length < 2) errors.push("Anota qué se entrega.")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.due)) errors.push("Elige la fecha de entrega.")
  if ((input.mode === "fee" || input.mode === "ambos") && input.fee <= 0) {
    errors.push("La tarifa fija tiene que ser mayor que cero.")
  }
  if (input.mode === "porcentaje" || input.mode === "ambos") {
    if (input.percent <= 0 || input.percent > 100) errors.push("El porcentaje va entre 0,01 y 100.")
    if (input.percentOf.trim().length < 2) errors.push("Indica sobre qué se calcula el porcentaje.")
  }
  return errors
}

export function validateReceipt(input: {
  payer: string
  receiver: string
  amount: number
  concept: string
  method: string
  date: string
}): string[] {
  const errors: string[] = []
  if (input.payer.trim().length < 2) errors.push("Falta quien paga.")
  if (input.receiver.trim().length < 2) errors.push("Falta quien recibe.")
  if (input.amount <= 0) errors.push("El monto tiene que ser mayor que cero.")
  if (input.concept.trim().length < 2) errors.push("Escribe el concepto del pago.")
  if (input.method.trim().length < 2) errors.push("Indica el medio de pago.")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.push("Elige la fecha del pago.")
  return errors
}

export function nextReceiptNumber(docs: Doc[]): string {
  let max = 0
  for (const doc of docs) {
    if (doc.kind !== "comprobante") continue
    const value = Number(doc.number.replace(/\D/g, ""))
    if (value > max) max = value
  }
  return `COMP-${String(max + 1).padStart(4, "0")}`
}

export function signatureCount(doc: Doc): { done: number; total: number } {
  if (doc.kind === "split") {
    return { done: doc.parties.filter((party) => party.signedAt).length, total: doc.parties.length }
  }
  if (doc.kind === "acuerdo") {
    return {
      done: Number(Boolean(doc.clientSignedAt)) + Number(Boolean(doc.workerSignedAt)),
      total: 2,
    }
  }
  return { done: doc.signedAt ? 1 : 0, total: 1 }
}

export function isSigned(doc: Doc): boolean {
  const count = signatureCount(doc)
  return count.total > 0 && count.done === count.total
}

export function docTitle(doc: Doc): string {
  if (doc.kind === "split") return doc.song
  if (doc.kind === "acuerdo") return doc.title
  return doc.concept
}

export function docKindLabel(kind: Doc["kind"]): string {
  if (kind === "split") return "Splitsheet"
  if (kind === "acuerdo") return "Acuerdo"
  return "Comprobante"
}

export function modeLabel(mode: PayMode): string {
  if (mode === "fee") return "Tarifa fija"
  if (mode === "porcentaje") return "Porcentaje"
  return "Tarifa y porcentaje"
}

export function sampleDocs(createdAt: string): Doc[] {
  const split: SplitDoc = {
    id: "ejemplo-split",
    kind: "split",
    sample: true,
    createdAt,
    song: "Marea (ejemplo)",
    aka: "Marea en Ñuñoa",
    sheetDate: "2026-12-02",
    parties: [
      {
        id: "ej-1",
        name: "Isla Ruiz",
        role: "Composición",
        email: "isla@estudio.test",
        affiliation: "SCD",
        publisher: "Isla Ruiz",
        percent: 60,
        signedName: null,
        signedAt: null,
      },
      {
        id: "ej-2",
        name: "Kenji Mora",
        role: "Producción",
        email: "kenji@estudio.test",
        affiliation: "SCD",
        publisher: "Estudio Mora",
        percent: 40,
        signedName: null,
        signedAt: null,
      },
    ],
    attachments: [],
  }
  const acuerdo: AcuerdoDoc = {
    id: "ejemplo-acuerdo",
    kind: "acuerdo",
    sample: true,
    createdAt,
    title: "Producción de Marea (ejemplo)",
    client: "Isla Ruiz",
    worker: "Kenji Mora",
    mode: "ambos",
    fee: 180000,
    percent: 15,
    percentOf: "las regalías del master",
    scope: "Producir, arreglar y entregar la sesión de Marea lista para mezcla.",
    deliverables: "Sesión, stems y un bounce en WAV.",
    due: "2026-12-20",
    clientSignedName: null,
    clientSignedAt: null,
    workerSignedName: null,
    workerSignedAt: null,
    attachments: [],
  }
  const receipt: ReceiptDoc = {
    id: "ejemplo-comprobante",
    kind: "comprobante",
    sample: true,
    createdAt,
    number: "COMP-0001",
    payer: "Isla Ruiz",
    receiver: "Kenji Mora",
    amount: 90000,
    concept: "Primera cuota de la producción de Marea (ejemplo)",
    method: "Transferencia",
    currency: "CLP",
    date: "2026-12-02",
    signedName: null,
    signedAt: null,
    status: "pendiente",
    acuerdoId: "ejemplo-acuerdo",
    attachments: [],
  }
  return [split, acuerdo, receipt]
}
