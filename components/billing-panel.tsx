"use client"

import { useState } from "react"
import Link from "next/link"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { ACCENTS, PLAN_PRICE, PLAN_USD } from "@/lib/plans"
import { formatCLP } from "@/lib/format"
import { PAY_PROOF_KEY } from "@/lib/pay-proof"
import { setAccent, setPlan } from "@/lib/store"
import type { PlanId } from "@/lib/types"

function safePayUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && (url.hostname.endsWith("paypal.com") || url.hostname.endsWith("transbank.cl"))
  } catch {
    return false
  }
}

const CARDS: { id: PlanId; name: string; points: string[] }[] = [
  { id: "free", name: "Compás Free", points: ["$0", "2 documentos nuevos por día", "8 likes por día", "Descubre"] },
  { id: "studio", name: "Compás Studio", points: ["$4.990 CLP o US$ 5 al mes", "Documentos y likes sin tope", "Ver quién te dio like", "Chat y reportes"] },
  { id: "vip", name: "Compás VIP", points: ["$9.990 CLP o US$ 10 al mes", "Todo lo de Studio", "Color de acento", "Sin topes"] },
]

export function BillingPanel() {
  const { snapshot } = useStore()
  const [notice, setNotice] = useState("")
  const [pending, setPending] = useState(false)
  const [currency, setCurrency] = useState<"CLP" | "USD">("USD")

  if (!snapshot.ready) return <Pending label="Abriendo los planes…" />

  async function pay(plan: "studio" | "vip", provider: "webpay" | "paypal") {
    setPending(true)
    setNotice("")
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, provider, currency: provider === "paypal" ? currency : "CLP" }),
      })
      const body = (await response.json()) as { url?: string; proof?: string; error?: string }
      if (body.url && body.proof && safePayUrl(body.url)) {
        sessionStorage.setItem(PAY_PROOF_KEY, body.proof)
        window.location.assign(body.url)
        window.setTimeout(() => setPending(false), 4000)
        return
      }
      setNotice(body.error || "Ese medio de pago no está conectado.")
      setPending(false)
    } catch {
      setNotice("No pude abrir el pago. Revisa la conexión e inténtalo de nuevo.")
      setPending(false)
    }
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl">Suscripción</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Hoy tienes {snapshot.plan === "free" ? "Free" : snapshot.plan === "studio" ? "Studio" : "VIP"}. Webpay cobra en pesos. PayPal en esta cuenta cobra en dólares: Studio US$ 5 y VIP US$ 10.
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Moneda del cobro">
        {(["USD", "CLP"] as const).map((code) => (
          <button
            key={code}
            type="button"
            className={currency === code ? "h-11 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground" : "h-11 rounded-md border border-border px-4 text-sm font-bold"}
            onClick={() => setCurrency(code)}
          >
            {code === "USD" ? "Dólares" : "Pesos chilenos"}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {CARDS.map((card) => (
          <article key={card.id} className={snapshot.plan === card.id ? "rounded-2xl border border-primary bg-card p-5" : "rounded-2xl border border-border bg-card p-5"}>
            <h2 className="text-2xl">{card.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {card.id === "free" ? "Incluido" : `${formatCLP(PLAN_PRICE[card.id])} · US$ ${PLAN_USD[card.id]} / mes`}
            </p>
            <ul className="mt-4 grid gap-1 text-sm">
              {card.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            {card.id === "free" ? (
              <button type="button" className="mt-4 h-11 w-full rounded-md border border-border text-sm font-bold" onClick={() => setPlan("free")}>
                Usar Free
              </button>
            ) : (
              <div className="mt-4 grid gap-2">
                <button type="button" className="h-11 rounded-md bg-primary text-sm font-bold text-primary-foreground" disabled={pending} onClick={() => void pay(card.id as "studio" | "vip", "webpay")}>
                  Pagar con Webpay
                </button>
                <button type="button" className="h-11 rounded-md border border-border text-sm font-bold" disabled={pending} onClick={() => void pay(card.id as "studio" | "vip", "paypal")}>
                  Suscribirme con PayPal · {currency === "USD" ? `US$ ${PLAN_USD[card.id as "studio" | "vip"]}` : formatCLP(PLAN_PRICE[card.id])}
                </button>
                <button
                  type="button"
                  className="h-11 rounded-md text-sm text-muted-foreground"
                  onClick={() => {
                    setPlan(card.id)
                    setNotice(`${card.name} quedó activo en este navegador, sin cobro.`)
                  }}
                >
                  Probar sin cobrar
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      {notice ? (
        <p className="text-sm" role="alert">
          {notice}
        </p>
      ) : null}
      {snapshot.plan === "vip" ? (
        <section className="rounded-2xl bg-card p-5">
          <h2 className="text-xl">Color de acento</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {ACCENTS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                className="size-10 rounded-full border border-white/20"
                style={{ background: color }}
                onClick={() => setAccent(color)}
              />
            ))}
          </div>
        </section>
      ) : null}
      <Link href="/reportes" className="text-sm font-bold text-primary">
        Ver reportes
      </Link>
    </div>
  )
}
