import { formatDay, formatMoney, formatCLP } from "@/lib/format"
import { modeLabel } from "@/lib/docs"
import { withAlias } from "@/lib/identity"
import type { AcuerdoDoc, ReceiptDoc, SplitDoc } from "@/lib/types"

const EXTRA: Record<string, number> = {
  "¡": 0xa1,
  "¢": 0xa2,
  "£": 0xa3,
  "¥": 0xa5,
  "§": 0xa7,
  "¨": 0xa8,
  "©": 0xa9,
  "ª": 0xaa,
  "«": 0xab,
  "¬": 0xac,
  "®": 0xae,
  "°": 0xb0,
  "±": 0xb1,
  "²": 0xb2,
  "³": 0xb3,
  "´": 0xb4,
  "µ": 0xb5,
  "·": 0xb7,
  "¸": 0xb8,
  "¹": 0xb9,
  "º": 0xba,
  "»": 0xbb,
  "¿": 0xbf,
  À: 0xc0,
  Á: 0xc1,
  Â: 0xc2,
  Ã: 0xc3,
  Ä: 0xc4,
  Å: 0xc5,
  Æ: 0xc6,
  Ç: 0xc7,
  È: 0xc8,
  É: 0xc9,
  Ê: 0xca,
  Ë: 0xcb,
  Ì: 0xcc,
  Í: 0xcd,
  Î: 0xce,
  Ï: 0xcf,
  Ñ: 0xd1,
  Ò: 0xd2,
  Ó: 0xd3,
  Ô: 0xd4,
  Õ: 0xd5,
  Ö: 0xd6,
  Ù: 0xd9,
  Ú: 0xda,
  Û: 0xdb,
  Ü: 0xdc,
  Ý: 0xdd,
  à: 0xe0,
  á: 0xe1,
  â: 0xe2,
  ã: 0xe3,
  ä: 0xe4,
  å: 0xe5,
  æ: 0xe6,
  ç: 0xe7,
  è: 0xe8,
  é: 0xe9,
  ê: 0xea,
  ë: 0xeb,
  ì: 0xec,
  í: 0xed,
  î: 0xee,
  ï: 0xef,
  ñ: 0xf1,
  ò: 0xf2,
  ó: 0xf3,
  ô: 0xf4,
  õ: 0xf5,
  ö: 0xf6,
  ù: 0xf9,
  ú: 0xfa,
  û: 0xfb,
  ü: 0xfc,
  ý: 0xfd,
  ÿ: 0xff,
}

function pdfLiteral(input: string): string {
  let out = ""
  for (const char of input) {
    const code = char.charCodeAt(0) < 128 ? char.charCodeAt(0) : (EXTRA[char] ?? 63)
    if (code === 40 || code === 41 || code === 92) {
      out += `\\${String.fromCharCode(code)}`
    } else if (code >= 32 && code < 127) {
      out += String.fromCharCode(code)
    } else if (code === 10) {
      out += "\\n"
    } else {
      out += `\\${code.toString(8).padStart(3, "0")}`
    }
  }
  return out
}

export function buildPdf(lines: string[]): Uint8Array {
  const pages: string[][] = [[]]
  for (const line of lines) {
    const current = pages[pages.length - 1]
    if (current.length >= 42) pages.push([])
    pages[pages.length - 1].push(line)
  }
  const objects: string[] = []
  objects.push("<< /Type /Catalog /Pages 2 0 R >>")
  const pageIds = pages.map((_, index) => 4 + index * 2)
  objects.push(`<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`)
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
  pages.forEach((page, index) => {
    const contentId = pageIds[index] + 1
    const commands = ["BT", "/F1 11 Tf", "48 760 Td", "16 TL"]
    page.forEach((line, lineIndex) => {
      const text = `(${pdfLiteral(line.slice(0, 110))}) Tj`
      commands.push(lineIndex === 0 ? text : `T* ${text}`)
    })
    commands.push("ET")
    const stream = commands.join("\n")
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
    )
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
  })

  let body = "%PDF-1.4\n"
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(body.length)
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = body.length
  body += `xref\n0 ${objects.length + 1}\n`
  body += "0000000000 65535 f \n"
  for (const offset of offsets.slice(1)) body += `${String(offset).padStart(10, "0")} 00000 n \n`
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(body)
}

export function downloadPdf(filename: string, lines: string[]) {
  const blob = new Blob([Uint8Array.from(buildPdf(lines))], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export type Draw =
  | { op: "text"; x: number; y: number; size: number; text: string; align?: "left" | "center"; bold?: boolean }
  | { op: "line"; x1: number; y1: number; x2: number; y2: number }
  | { op: "rect"; x: number; y: number; w: number; h: number }

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim()
  return clean.length > max ? `${clean.slice(0, max - 3)}...` : clean
}

function wrap(value: string, size = 78): string[] {
  const words = value.replace(/\s+/g, " ").trim().split(" ").filter(Boolean)
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (next.length > size && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function streamOf(draws: Draw[]): string {
  const commands: string[] = []
  for (const draw of draws) {
    if (draw.op === "line") {
      commands.push(`0.8 w ${draw.x1} ${draw.y1} m ${draw.x2} ${draw.y2} l S`)
    } else if (draw.op === "rect") {
      commands.push(`0.9 w ${draw.x} ${draw.y} ${draw.w} ${draw.h} re S`)
    } else {
      const width = draw.text.length * draw.size * 0.5
      const x = draw.align === "center" ? draw.x - width / 2 : draw.x
      commands.push(
        "BT",
        `/${draw.bold ? "F2" : "F1"} ${draw.size} Tf`,
        `1 0 0 1 ${x.toFixed(2)} ${draw.y.toFixed(2)} Tm`,
        `(${pdfLiteral(clip(draw.text, 88))}) Tj`,
        "ET",
      )
    }
  }
  return commands.join("\n")
}

export function buildDrawnPdf(pages: Draw[][]): Uint8Array {
  const objects: string[] = []
  objects.push("<< /Type /Catalog /Pages 2 0 R >>")
  const pageIds = pages.map((_, index) => 5 + index * 2)
  objects.push(`<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`)
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
  pages.forEach((page, index) => {
    const contentId = pageIds[index] + 1
    const stream = streamOf(page)
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
    )
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
  })
  let body = "%PDF-1.4\n"
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(body.length)
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets.slice(1)) body += `${String(offset).padStart(10, "0")} 00000 n \n`
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(body)
}

function text(x: number, y: number, size: number, value: string, bold = false, align: "left" | "center" = "left"): Draw {
  return { op: "text", x, y, size, text: value || "", bold, align }
}

export function splitSheetPages(doc: SplitDoc): Draw[][] {
  const draws: Draw[] = []
  draws.push(text(306, 748, 20, "Splitsheet", true, "center"))
  draws.push(text(390, 714, 10, "Fecha", true))
  draws.push({ op: "line", x1: 430, y1: 712, x2: 560, y2: 712 })
  draws.push(text(434, 716, 10, doc.sheetDate ? formatDay(doc.sheetDate) : ""))
  draws.push(text(48, 680, 10, "Obra", true))
  draws.push({ op: "line", x1: 88, y1: 678, x2: 560, y2: 678 })
  draws.push(text(94, 682, 11, doc.song))
  draws.push(text(48, 652, 10, "AKA", true))
  draws.push({ op: "line", x1: 88, y1: 650, x2: 560, y2: 650 })
  draws.push(text(94, 654, 11, doc.aka || ""))

  const top = 600
  const cols = [48, 230, 340, 470, 564]
  const headerH = 34
  const rowH = 46
  const rows = Math.max(doc.parties.length, 5)
  const tableBottom = top - headerH - rows * rowH
  draws.push({ op: "rect", x: 48, y: tableBottom, w: 516, h: top - tableBottom })
  for (const x of [230, 340, 470]) draws.push({ op: "line", x1: x, y1: top, x2: x, y2: tableBottom })
  draws.push({ op: "line", x1: 48, y1: top - headerH, x2: 564, y2: top - headerH })
  const headers = [
    ["Autor", "Nombre y contacto"],
    ["Afiliación", "SCD, ASCAP, BMI"],
    ["Editorial", "Nombre y contacto"],
    ["Participación", "%"],
  ]
  headers.forEach((pair, index) => {
    draws.push(text(cols[index] + 6, top - 14, 8, pair[0], true))
    draws.push(text(cols[index] + 6, top - 26, 7, pair[1]))
  })
  for (let index = 0; index < rows; index += 1) {
    const y = top - headerH - index * rowH
    if (index < rows - 1) draws.push({ op: "line", x1: 48, y1: y - rowH, x2: 564, y2: y - rowH })
    const party = doc.parties[index]
    if (!party) continue
    draws.push(text(cols[0] + 6, y - 14, 9, party.name, true))
    draws.push(text(cols[0] + 6, y - 26, 8, party.alias || party.role || ""))
    draws.push(text(cols[0] + 6, y - 38, 7, party.email || ""))
    draws.push(text(cols[1] + 6, y - 18, 8, party.affiliation || party.role))
    draws.push(text(cols[2] + 6, y - 14, 8, party.publisher))
    draws.push(text(cols[3] + 16, y - 18, 12, String(party.percent), true))
  }
  let y = tableBottom - 28
  draws.push(text(306, y, 9, "Las partes confirman que el reparto de arriba es el correcto.", false, "center"))
  y -= 34
  const slots = Math.max(doc.parties.length, 4)
  for (let index = 0; index < slots && y > 64; index += 1) {
    const party = doc.parties[index]
    draws.push({ op: "line", x1: 48, y1: y, x2: 280, y2: y })
    draws.push({ op: "line", x1: 340, y1: y, x2: 520, y2: y })
    draws.push(text(48, y - 12, 8, "Firma"))
    draws.push(text(340, y - 12, 8, "Fecha"))
    if (party?.signedName) draws.push(text(48, y + 4, 11, party.signedName))
    if (party?.signedAt) draws.push(text(340, y + 4, 10, formatDay(party.signedAt.slice(0, 10))))
    y -= 38
  }
  return [draws]
}

export function receiptPages(doc: ReceiptDoc): Draw[][] {
  const draws: Draw[] = []
  draws.push(text(306, 730, 11, "Compás", false, "center"))
  draws.push(text(306, 700, 22, "Comprobante de pago", true, "center"))
  draws.push(text(48, 660, 11, doc.number, true))
  draws.push(text(360, 660, 11, `Fecha  ${formatDay(doc.date)}`))
  draws.push({ op: "rect", x: 48, y: 560, w: 516, h: 72 })
  draws.push(text(64, 604, 10, "Monto", true))
  draws.push(text(64, 578, 22, formatMoney(doc.amount, doc.currency), true))
  const rows: [string, string][] = [
    ["Quien paga", withAlias(doc.payer, doc.payerAlias || "")],
    ["Quien recibe", withAlias(doc.receiver, doc.receiverAlias || "")],
    ["Concepto", doc.concept],
    ["Medio", doc.method],
    ["Moneda", doc.currency || "CLP"],
  ]
  rows.forEach((row, index) => {
    const y = 520 - index * 36
    draws.push(text(48, y, 9, row[0], true))
    draws.push({ op: "line", x1: 150, y1: y - 2, x2: 560, y2: y - 2 })
    draws.push(text(156, y, 11, row[1]))
  })
  draws.push({ op: "line", x1: 48, y1: 250, x2: 280, y2: 250 })
  draws.push(text(48, 236, 8, "Firma de quien recibe"))
  if (doc.signedName) draws.push(text(48, 256, 14, doc.signedName))
  if (doc.signedAt) draws.push(text(48, 220, 9, formatDay(doc.signedAt.slice(0, 10))))
  return [draws]
}

export function acuerdoPages(doc: AcuerdoDoc): Draw[][] {
  const draws: Draw[] = []
  draws.push(text(306, 748, 11, "Compás", false, "center"))
  draws.push(text(306, 718, 20, "Acuerdo de trabajo", true, "center"))
  draws.push({ op: "line", x1: 48, y1: 704, x2: 564, y2: 704 })
  draws.push(text(48, 678, 14, doc.title, true))
  draws.push(text(48, 650, 9, "Quien encarga", true))
  draws.push(text(160, 650, 11, withAlias(doc.client, doc.clientAlias || "")))
  draws.push(text(48, 628, 9, "Quien realiza", true))
  draws.push(text(160, 628, 11, withAlias(doc.worker, doc.workerAlias || "")))
  draws.push(text(48, 600, 9, "Modalidad", true))
  draws.push(text(160, 600, 11, modeLabel(doc.mode)))
  let y = 572
  if (doc.mode !== "porcentaje") {
    draws.push(text(48, y, 9, "Tarifa fija", true))
    draws.push(text(160, y, 11, formatCLP(doc.fee)))
    y -= 22
  }
  if (doc.mode !== "fee") {
    draws.push(text(48, y, 9, "Porcentaje", true))
    draws.push(text(160, y, 11, `${doc.percent}% de ${doc.percentOf}`))
    y -= 22
  }
  y -= 8
  draws.push(text(48, y, 11, "Alcance", true))
  y -= 16
  for (const line of wrap(doc.scope).slice(0, 8)) {
    draws.push(text(48, y, 10, line))
    y -= 14
  }
  y -= 8
  draws.push(text(48, y, 11, "Entrega", true))
  y -= 16
  for (const line of wrap(doc.deliverables).slice(0, 6)) {
    draws.push(text(48, y, 10, line))
    y -= 14
  }
  y -= 8
  draws.push(text(48, y, 10, `Fecha de entrega  ${formatDay(doc.due)}`))
  const sign = Math.min(y - 48, 180)
  draws.push({ op: "line", x1: 48, y1: sign, x2: 250, y2: sign })
  draws.push({ op: "line", x1: 320, y1: sign, x2: 522, y2: sign })
  draws.push(text(48, sign - 14, 8, "Firma de quien encarga"))
  draws.push(text(320, sign - 14, 8, "Firma de quien realiza"))
  if (doc.clientSignedName) draws.push(text(48, sign + 6, 12, doc.clientSignedName))
  if (doc.workerSignedName) draws.push(text(320, sign + 6, 12, doc.workerSignedName))
  return [draws]
}

export function downloadDrawnPdf(filename: string, pages: Draw[][]) {
  const blob = new Blob([Uint8Array.from(buildDrawnPdf(pages))], { type: "application/pdf" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
