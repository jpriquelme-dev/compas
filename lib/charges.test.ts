import assert from "node:assert/strict"
import test from "node:test"
import { dropCharge, ownsCharge, peekCharge, rememberCharge } from "./charges.ts"

test("solo la sesión que abrió el pago puede confirmarlo", () => {
  rememberCharge("token-a", "studio", 4990, "proof-a")
  assert.deepEqual(peekCharge("token-a"), { plan: "studio", amount: 4990 })
  assert.equal(ownsCharge("token-a", "proof-a"), true)
  assert.equal(ownsCharge("token-a", "proof-b"), false)
  assert.equal(ownsCharge("token-a", ""), false)
  assert.equal(ownsCharge("token-missing", "proof-a"), false)
  dropCharge("token-a")
  assert.equal(peekCharge("token-a"), null)
  assert.equal(ownsCharge("token-a", "proof-a"), false)
})
