import assert from "node:assert/strict"
import test from "node:test"
import { formatDay, formatObra } from "./format.ts"
import { planCharge } from "./plans.ts"
import { obraRecipients } from "./recipients.ts"

test("la fecha de la obra es dia mes año", () => {
  assert.equal(formatDay("2026-12-03"), "03 12 2026")
  assert.equal(formatObra("2026-12-03T15:00:00.000Z"), "03 12 2026")
})

test("paypal cobra 5 o 10 dolares", () => {
  assert.deepEqual(planCharge("studio", "USD"), { currency: "USD", amount: 5, paypalValue: "5.00" })
  assert.deepEqual(planCharge("vip", "USD"), { currency: "USD", amount: 10, paypalValue: "10.00" })
  assert.equal(planCharge("studio", "CLP").amount, 4990)
  assert.equal(planCharge("vip", "CLP").amount, 9990)
})

test("la obra avisa a los otros correos", () => {
  const people = obraRecipients(
    [
      { name: "Camila", email: "Camila@estudio.test" },
      { name: "Nico", email: "nico@estudio.test" },
      { name: "Nico otra vez", email: "nico@estudio.test" },
    ],
    "camila@estudio.test",
  )
  assert.deepEqual(people, [{ name: "Nico", email: "nico@estudio.test" }])
})
