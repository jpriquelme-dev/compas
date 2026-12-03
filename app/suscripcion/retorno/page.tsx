"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { PAY_PROOF_KEY } from "@/lib/pay-proof"
import { setPlan } from "@/lib/store"
import type { PlanId } from "@/lib/types"

function ReturnInner() {
  const params = useSearchParams()
  const provider = params.get("provider")
  const token = params.get("token_ws") || params.get("token") || ""
  const cancelled = Boolean(params.get("TBK_TOKEN"))
  const known = provider === "webpay" || provider === "paypal"
  const [text, setText] = useState<string | null>(null)

  useEffect(() => {
    if (cancelled || !known || !token || (provider !== "webpay" && provider !== "paypal")) return
    const proof = sessionStorage.getItem(PAY_PROOF_KEY) || ""
    let live = true
    void fetch("/api/billing/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider, token, proof }),
    })
      .then((response) => response.json())
      .then((body: { ok?: boolean; plan?: PlanId; error?: string }) => {
        if (!live) return
        if (body.ok && (body.plan === "studio" || body.plan === "vip")) {
          sessionStorage.removeItem(PAY_PROOF_KEY)
          setPlan(body.plan)
          setText(body.plan === "vip" ? "VIP quedó activo." : "Studio quedó activo.")
          return
        }
        setText(body.error || "El pago no se confirmó.")
      })
      .catch(() => {
        if (live) setText("No pude confirmar el pago.")
      })
    return () => {
      live = false
    }
  }, [cancelled, known, provider, token])

  const shown = cancelled ? "El pago se canceló." : !known || !token ? "No reconocí el medio de pago." : text || "Confirmando el pago…"

  return (
    <div className="grid max-w-md gap-3">
      <h1 className="text-4xl">Pago</h1>
      <p>{shown}</p>
      <Link href="/suscripcion" className="text-sm font-bold text-primary">
        Volver a suscripción
      </Link>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Confirmando el pago…</p>}>
      <ReturnInner />
    </Suspense>
  )
}
