const pending = new Map<string, { plan: "studio" | "vip"; amount: number }>()

export function rememberCharge(token: string, plan: "studio" | "vip", amount: number) {
  pending.set(token, { plan, amount })
}

export function peekCharge(token: string) {
  return pending.get(token) ?? null
}

export function dropCharge(token: string) {
  pending.delete(token)
}
