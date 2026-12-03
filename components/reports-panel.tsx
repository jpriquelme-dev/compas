"use client"

import Link from "next/link"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { isSigned } from "@/lib/docs"
import { formatCLP } from "@/lib/format"
import { paymentTotals } from "@/lib/payments"
import { planAllows } from "@/lib/plans"

export function ReportsPanel() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo los reportes…" />
  if (!planAllows(snapshot.plan, "reports")) {
    return (
      <div className="max-w-md rounded-2xl bg-card p-6">
        <h1 className="text-3xl">Reportes</h1>
        <p className="mt-2 text-sm text-muted-foreground">Studio y VIP reúnen documentos, pagos y likes.</p>
        <Link href="/suscripcion" className="mt-4 inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground">
          Ver planes
        </Link>
      </div>
    )
  }
  const payments = paymentTotals(snapshot.documents)
  const mutual = snapshot.incoming.filter((id) => snapshot.likes.includes(id)).length
  const rows = [
    ["Documentos", String(snapshot.documents.length)],
    ["Firmados", String(snapshot.documents.filter(isSigned).length)],
    ["Por conciliar", formatCLP(payments.pending)],
    ["Likes que diste", String(snapshot.likes.length)],
    ["Likes que te dieron", String(snapshot.incoming.length)],
    ["Likes mutuos", String(mutual)],
  ]
  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="text-4xl">Reportes</h1>
      <ul className="grid gap-2 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <li key={label} className="rounded-lg bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
