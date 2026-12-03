import { createHash, timingSafeEqual } from "node:crypto"

type Charge = {
  plan: "studio" | "vip"
  amount: number
  proofHash: string
}

const pending = new Map<string, Charge>()

function hashProof(proof: string): string {
  return createHash("sha256").update(proof).digest("hex")
}

export function rememberCharge(token: string, plan: "studio" | "vip", amount: number, proof: string) {
  pending.set(token, { plan, amount, proofHash: hashProof(proof) })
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
