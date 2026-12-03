import { createHash, timingSafeEqual } from "node:crypto"

type Charge = {
  plan: "studio" | "vip"
  amount: number
  proofHash: string
  paypalHost?: string
  currency: "CLP" | "USD"
  viewerSub?: string
}

const pending = new Map<string, Charge>()

function hashProof(proof: string): string {
  return createHash("sha256").update(proof).digest("hex")
}

export function rememberCharge(
  token: string,
  plan: "studio" | "vip",
  amount: number,
  proof: string,
  paypalHost?: string,
  currency: "CLP" | "USD" = "CLP",
  viewerSub?: string,
) {
  pending.set(token, { plan, amount, proofHash: hashProof(proof), paypalHost, currency, viewerSub })
}

export function chargeViewer(token: string): string {
  return pending.get(token)?.viewerSub || ""
}

export function chargeCurrency(token: string): "CLP" | "USD" {
  return pending.get(token)?.currency === "USD" ? "USD" : "CLP"
}

export function chargePaypalHost(token: string): string | null {
  const host = pending.get(token)?.paypalHost
  if (host === "https://api-m.paypal.com" || host === "https://api-m.sandbox.paypal.com") return host
  return null
}

export function peekCharge(token: string) {
  const charge = pending.get(token)
  if (!charge) return null
  return { plan: charge.plan, amount: charge.amount }
}

export function ownsCharge(token: string, proof: string): boolean {
  const charge = pending.get(token)
  if (!charge || !proof) return false
  const left = Buffer.from(charge.proofHash)
  const right = Buffer.from(hashProof(proof))
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function dropCharge(token: string) {
  pending.delete(token)
}
