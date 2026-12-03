import assert from "node:assert/strict"
import test from "node:test"
import { demoLimitMessage, documentLimitMessage, likeLimitMessage, planAllows } from "./plans.ts"
import type { Doc } from "./types.ts"

test("free corta el tercer documento del día", () => {
  const now = new Date("2026-12-02T15:00:00.000Z")
  const docs = [
    { sample: false, createdAt: "2026-12-02T12:00:00.000Z" },
    { sample: true, createdAt: "2026-12-02T14:00:00.000Z" },
  ] as Doc[]
  assert.equal(documentLimitMessage("free", docs, now), null)
  docs.push({ sample: false, createdAt: "2026-12-02T13:00:00.000Z" } as Doc)
  assert.match(documentLimitMessage("free", docs, now) || "", /2 documentos/)
  assert.equal(documentLimitMessage("studio", docs, now), null)
})

test("studio ve likes y el chat, vip también el color", () => {
  assert.equal(planAllows("free", "chat"), false)
  assert.equal(planAllows("studio", "likes"), true)
  assert.equal(planAllows("studio", "custom"), false)
  assert.equal(planAllows("vip", "custom"), true)
  assert.equal(likeLimitMessage("free", Array.from({ length: 8 }, () => "2026-12-02T15:00:00.000Z"), new Date("2026-12-02T18:00:00.000Z"))?.includes("8 likes"), true)
})

test("el demo cabe según el plan y pesa hasta 5 MB", () => {
  assert.match(demoLimitMessage("free", 1) || "", /1 demo/)
  assert.equal(demoLimitMessage("free", 0), null)
  assert.match(demoLimitMessage("studio", 5) || "", /5 demos/)
  assert.equal(demoLimitMessage("studio", 4), null)
  assert.equal(demoLimitMessage("vip", 40), null)
})
