import assert from "node:assert/strict"
import test from "node:test"
import { equalSplit, nextReceiptNumber, sumPercent, validateAcuerdo, validateSplit } from "./docs.ts"
import { parseSpotify } from "./spotify.ts"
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
})
