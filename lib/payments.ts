import type { Doc, ReceiptDoc } from "@/lib/types"

export function isReceipt(doc: Doc): doc is ReceiptDoc {
  return doc.kind === "comprobante"
}

export function paymentTotals(docs: Doc[]) {
  const receipts = docs.filter(isReceipt)
  const received = receipts.reduce((sum, doc) => sum + doc.amount, 0)
  const reconciled = receipts
    .filter((doc) => doc.status === "conciliado")
    .reduce((sum, doc) => sum + doc.amount, 0)
  const expected = docs.reduce((sum, doc) => {
    if (doc.kind !== "acuerdo") return sum
    if (doc.mode === "porcentaje") return sum
    return sum + doc.fee
  }, 0)
  return {
    received,
    reconciled,
    pending: received - reconciled,
    expected,
    open: Math.max(expected - reconciled, 0),
  }
}
