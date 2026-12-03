import assert from "node:assert/strict"
import test from "node:test"
import { paypalFailure } from "./paypal"
import { isAppOwner } from "./owner"

test("only the owner opens the admin panel", () => {
  assert.equal(isAppOwner({ kind: "person", userId: 375050099, email: "otro@example.com" }), true)
  assert.equal(isAppOwner({ kind: "person", userId: 0, email: "JpriquelmeEspinosa@gmail.com" }), true)
  assert.equal(isAppOwner({ kind: "person", userId: 1, email: "dev@example.com" }), false)
  assert.equal(isAppOwner({ kind: "key", userId: 375050099, email: "" }), false)
})

test("paypal checkout names the failure", () => {
  assert.equal(paypalFailure("CURRENCY_NOT_SUPPORTED"), "PayPal no acepta pesos chilenos en esta cuenta.")
  assert.equal(paypalFailure("INSTRUMENT_DECLINED"), "PayPal no abrió el pago (INSTRUMENT_DECLINED).")
  assert.equal(paypalFailure("not a code"), "PayPal no abrió el pago.")
  assert.equal(paypalFailure(undefined), "PayPal no abrió el pago.")
})
