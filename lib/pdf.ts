import { formatDay, formatMoney, formatCLP, formatObra } from "@/lib/format"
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
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>")
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>")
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
  draws.push(text(306, 752, 9, "COMPAS", false, "center"))
  draws.push(text(306, 722, 26, "Splitsheet", true, "center"))
  draws.push(text(306, 702, 11, "Reparto de la obra", false, "center"))
  draws.push(text(48, 668, 16, doc.song, true))
  let y = 648
  if (doc.aka) {
    draws.push(text(48, y, 11, `AKA ${doc.aka}`))
    y -= 16
  }
  if (doc.sheetDate) {
    draws.push(text(48, y, 11, formatDay(doc.sheetDate)))
    y -= 16
  }
  y -= 12
  const cols = [48, 210, 330, 470, 564]
  const headerH = 22
  const rowH = 36
  const top = y
  const rows = Math.max(doc.parties.length, 1)
  const tableBottom = top - headerH - rows * rowH
  draws.push({ op: "rect", x: 48, y: tableBottom, w: 516, h: top - tableBottom })
  for (const x of [210, 330, 470]) draws.push({ op: "line", x1: x, y1: top, x2: x, y2: tableBottom })
  draws.push({ op: "line", x1: 48, y1: top - headerH, x2: 564, y2: top - headerH })
  ;["Autor", "Afiliación", "Editorial", "%"].forEach((label, index) => {
    draws.push(text(cols[index] + 6, top - 15, 9, label, true))
  })
  doc.parties.forEach((party, index) => {
    const rowTop = top - headerH - index * rowH
    if (index < rows - 1) draws.push({ op: "line", x1: 48, y1: rowTop - rowH, x2: 564, y2: rowTop - rowH })
    draws.push(text(cols[0] + 6, rowTop - 14, 10, party.name, true))
    draws.push(text(cols[0] + 6, rowTop - 26, 8, party.alias ? `Nombre artístico: ${party.alias}` : party.role || ""))
    draws.push(text(cols[1] + 6, rowTop - 16, 9, party.affiliation || "—"))
    draws.push(text(cols[2] + 6, rowTop - 16, 9, party.publisher || "—"))
    draws.push(text(cols[3] + 14, rowTop - 16, 11, String(party.percent), true))
  })
  y = tableBottom - 36
  for (const party of doc.parties) {
    if (y < 72) break
    draws.push(text(48, y + 28, 8, (party.role || "Parte").toUpperCase()))
    if (party.signedName) draws.push(text(48, y + 10, 14, party.signedName))
    draws.push({ op: "line", x1: 48, y1: y, x2: 280, y2: y })
    draws.push(text(48, y - 14, 9, party.signedName ? `Firma de ${party.name}` : `Firma de ${party.name}`))
    if (party.signedAt) draws.push(text(300, y + 4, 10, formatObra(party.signedAt)))
    y -= 52
  }
  return [draws]
}

export function receiptPages(doc: ReceiptDoc): Draw[][] {
  const draws: Draw[] = []
  draws.push(text(306, 752, 9, "COMPAS", false, "center"))
  draws.push(text(306, 720, 26, "Comprobante de pago", true, "center"))
  draws.push(text(48, 680, 12, doc.number, true))
  const rows: [string, string][] = [
    ["QUIEN PAGA", withAlias(doc.payer, doc.payerAlias || "")],
    ["QUIEN RECIBE", withAlias(doc.receiver, doc.receiverAlias || "")],
    ["MONTO", formatMoney(doc.amount, doc.currency)],
    ["CONCEPTO", doc.concept],
    ["MEDIO", `${doc.method} · ${doc.currency || "CLP"}`],
    ["FECHA", formatDay(doc.date)],
  ]
  draws.push({ op: "rect", x: 48, y: 300, w: 516, h: 360 })
  rows.forEach((row, index) => {
    const y = 630 - index * 48
    draws.push(text(64, y, 8, row[0], true))
    draws.push(text(64, y - 18, index === 2 ? 16 : 12, row[1], index === 2))
  })
  draws.push(text(64, 250, 8, "RECIBÍ EL PAGO"))
  if (doc.signedName) draws.push(text(64, 228, 16, doc.signedName))
  draws.push({ op: "line", x1: 64, y1: 210, x2: 280, y2: 210 })
  draws.push(text(64, 196, 9, `Firma de ${doc.receiver}`))
  if (doc.signedAt) draws.push(text(300, 214, 10, formatObra(doc.signedAt)))
  return [draws]
}

export function acuerdoPages(doc: AcuerdoDoc): Draw[][] {
  const draws: Draw[] = []
  draws.push(text(306, 752, 9, "COMPAS", false, "center"))
  draws.push(text(306, 720, 26, "Acuerdo de trabajo", true, "center"))
  draws.push(text(48, 680, 16, doc.title, true))
  draws.push(text(48, 656, 11, `${withAlias(doc.client, doc.clientAlias || "")} encarga el trabajo. ${withAlias(doc.worker, doc.workerAlias || "")} lo realiza.`))
  draws.push(text(48, 636, 11, `Modalidad: ${modeLabel(doc.mode)}.`))
  let y = 616
  if (doc.mode !== "porcentaje") {
    draws.push(text(48, y, 11, `Tarifa fija: ${formatCLP(doc.fee)}.`))
    y -= 16
  }
  if (doc.mode !== "fee") {
    draws.push(text(48, y, 11, `Porcentaje: ${doc.percent}% de ${doc.percentOf}.`))
    y -= 16
  }
  y -= 10
  draws.push(text(48, y, 14, "Alcance", true))
  y -= 16
  for (const line of wrap(doc.scope, 86).slice(0, 6)) {
    draws.push(text(48, y, 11, line))
    y -= 14
  }
  y -= 8
  draws.push(text(48, y, 14, "Entrega", true))
  y -= 16
  for (const line of wrap(doc.deliverables, 86).slice(0, 5)) {
    draws.push(text(48, y, 11, line))
    y -= 14
  }
  y -= 8
  draws.push(text(48, y, 11, `Fecha de entrega: ${formatDay(doc.due)}.`))
  const sign = Math.max(96, Math.min(y - 56, 200))
  draws.push({ op: "rect", x: 48, y: sign - 36, w: 516, h: 8 })
  draws.push(text(48, sign + 28, 8, "QUIEN ENCARGA"))
  draws.push(text(320, sign + 28, 8, "QUIEN HACE EL TRABAJO"))
  if (doc.clientSignedName) draws.push(text(48, sign + 8, 14, doc.clientSignedName))
  if (doc.workerSignedName) draws.push(text(320, sign + 8, 14, doc.workerSignedName))
  draws.push({ op: "line", x1: 48, y1: sign, x2: 250, y2: sign })
  draws.push({ op: "line", x1: 320, y1: sign, x2: 522, y2: sign })
  draws.push(text(48, sign - 14, 9, `Firma de ${doc.client}`))
  draws.push(text(320, sign - 14, 9, `Firma de ${doc.worker}`))
  if (doc.clientSignedAt) draws.push(text(48, sign - 28, 9, formatObra(doc.clientSignedAt)))
  if (doc.workerSignedAt) draws.push(text(320, sign - 28, 9, formatObra(doc.workerSignedAt)))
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
