import assert from "node:assert/strict"
import test from "node:test"
import { equalSplit, nextReceiptNumber, sumPercent, validateAcuerdo, validateSplit } from "./docs.ts"
import { passwordIssues } from "./password.ts"
import { buildDrawnPdf, buildPdf, receiptPages, splitSheetPages } from "./pdf.ts"
import { paymentTotals } from "./payments.ts"
import { documentText } from "./share.ts"
import { parseSpotify, safeCover, safePreview } from "./spotify.ts"
import type { Doc } from "./types.ts"

test("un reparto igual suma 100", () => {
  for (const count of [1, 2, 3, 6, 7]) {
    const parts = equalSplit(count)
    assert.equal(parts.length, count)
    assert.equal(sumPercent(parts), 100)
  }
})

test("el splitsheet exige dos partes y 100 por ciento", () => {
  assert.deepEqual(validateSplit("Marea", [{ name: "Isla", percent: 60 }, { name: "Kenji", percent: 40 }]), [])
  const errors = validateSplit("M", [{ name: "Isla", percent: 70 }, { name: "", percent: 20 }])
  assert.ok(errors.some((error) => error.includes("100")))
  assert.ok(errors.some((error) => error.includes("nombre")))
})

test("el acuerdo pide fee, porcentaje o los dos", () => {
  const base = {
    title: "Marea",
    client: "Isla Ruiz",
    worker: "Kenji Mora",
    scope: "Producir la sesión completa.",
    deliverables: "Stems",
    due: "2026-12-20",
    percentOf: "el master",
  }
  assert.deepEqual(validateAcuerdo({ ...base, mode: "fee", fee: 1000, percent: 0 }), [])
  assert.ok(validateAcuerdo({ ...base, mode: "fee", fee: 0, percent: 0 }).some((error) => error.includes("tarifa")))
  assert.deepEqual(validateAcuerdo({ ...base, mode: "porcentaje", fee: 0, percent: 15 }), [])
  assert.ok(
    validateAcuerdo({ ...base, mode: "ambos", fee: 0, percent: 15 }).some((error) => error.includes("tarifa")),
  )
})

test("el comprobante siguiente sube el número", () => {
  const docs = [{ kind: "comprobante", number: "COMP-0007" }] as Doc[]
  assert.equal(nextReceiptNumber(docs), "COMP-0008")
  assert.equal(nextReceiptNumber([]), "COMP-0001")
})

test("la conciliación separa lo recibido de lo cuadrado", () => {
  const docs = [
    { kind: "comprobante", amount: 90000, status: "conciliado" },
    { kind: "comprobante", amount: 40000, status: "pendiente" },
    { kind: "acuerdo", mode: "ambos", fee: 180000 },
    { kind: "acuerdo", mode: "porcentaje", fee: 0 },
  ] as Doc[]
  const totals = paymentTotals(docs)
  assert.equal(totals.received, 130000)
  assert.equal(totals.reconciled, 90000)
  assert.equal(totals.pending, 40000)
  assert.equal(totals.expected, 180000)
  assert.equal(totals.open, 90000)
})

test("el pdf y el mensaje llevan el nombre de la obra", () => {
  const doc = {
    kind: "split",
    song: "Marea",
    createdAt: "2026-12-02T15:00:00.000Z",
    parties: [{ name: "Isla Ruiz", role: "Composición", percent: 100, signedName: null }],
    attachments: [],
  } as Doc
  assert.match(documentText(doc), /Marea/)
  assert.match(documentText(doc), /Isla Ruiz/)
  const pdf = new TextDecoder().decode(buildPdf(documentText(doc).split("\n")))
  assert.match(pdf, /%PDF-1.4/)
  assert.match(pdf, /Marea/)
})

test("la contraseña pide mayúscula, número y signo", () => {
  assert.ok(passwordIssues("corta").length >= 3)
  assert.deepEqual(passwordIssues("Demo123!"), [])
})

test("el splitsheet y el comprobante salen como formulario", () => {
  const split = {
    kind: "split",
    song: "Marea",
    aka: "Marea en Nunoa",
    sheetDate: "2026-12-02",
    parties: [
      {
        name: "Isla Ruiz",
        email: "isla@estudio.test",
        affiliation: "SCD",
        publisher: "Isla Ruiz",
        percent: 60,
        signedName: "Isla Ruiz",
        signedAt: "2026-12-02T15:00:00.000Z",
      },
    ],
  } as Doc
  const sheet = new TextDecoder().decode(buildDrawnPdf(splitSheetPages(split as Extract<Doc, { kind: "split" }>)))
  assert.match(sheet, /%PDF-1.4/)
  assert.match(sheet, /Splitsheet/)
  assert.match(sheet, /Reparto de la obra/)
  assert.match(sheet, /02 12 2026/)
  assert.match(sheet, / re S/)
  assert.match(sheet, /Marea/)
  const named = {
    ...split,
    parties: [{ ...(split as Extract<Doc, { kind: "split" }>).parties[0], alias: "Isla" }],
  } as Extract<Doc, { kind: "split" }>
  const namedPdf = new TextDecoder().decode(buildDrawnPdf(splitSheetPages(named)))
  assert.match(namedPdf, /Isla/)
  const receipt = {
    kind: "comprobante",
    number: "COMP-0001",
    payer: "Isla Ruiz",
    receiver: "Kenji Mora",
    amount: 120,
    concept: "Mezcla",
    method: "Transferencia",
    currency: "USD",
    date: "2026-12-02",
    status: "conciliado",
    signedName: null,
    signedAt: null,
  } as Doc
  const paper = new TextDecoder().decode(buildDrawnPdf(receiptPages(receipt as Extract<Doc, { kind: "comprobante" }>)))
  assert.match(paper, /USD/)
  assert.doesNotMatch(paper, /concili/)
  assert.match(documentText(receipt), /USD/)
  assert.doesNotMatch(documentText(receipt), /concili/)
})

test("un enlace de Spotify se queda en el id del tema", () => {
  assert.deepEqual(parseSpotify("https://open.spotify.com/track/11dFghVXANMlKmJXsNCbNl?si=abc"), {
    kind: "track",
    id: "11dFghVXANMlKmJXsNCbNl",
  })
  assert.deepEqual(parseSpotify("spotify:album:4cOdK2wGLETKBW3PvgPWqT"), {
    kind: "album",
    id: "4cOdK2wGLETKBW3PvgPWqT",
  })
  assert.equal(parseSpotify("https://example.com/track/11dFghVXANMlKmJXsNCbNl"), null)
  assert.equal(parseSpotify("https://open.spotify.com/track/corto"), null)
  assert.equal(safeCover("https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02eb5f76f144cef956ea55c913").includes("spotifycdn.com"), true)
  assert.equal(safeCover("https://evil.example/cover.jpg"), "")
  assert.equal(safePreview("https://p.scdn.co/mp3-preview/fd1c8c25359f657bcaaefdd6e6a134bf8920daeb").includes("mp3-preview"), true)
  assert.equal(safePreview("https://evil.example/mp3-preview/x"), "")
})
