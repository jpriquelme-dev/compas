export function paypalFailure(issue: string | undefined): string {
  if (issue === "CURRENCY_NOT_SUPPORTED") return "PayPal no acepta pesos chilenos en esta cuenta."
  if (issue && /^[A-Z0-9_]{3,48}$/.test(issue)) return `PayPal no abrió el pago (${issue}).`
  return "PayPal no abrió el pago."
}
