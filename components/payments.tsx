"use client"

import Link from "next/link"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { docTitle } from "@/lib/docs"
import { formatCLP, formatDay, formatMoney } from "@/lib/format"
import { paymentTotals } from "@/lib/payments"
import { setReceiptState } from "@/lib/store"

export function Payments() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo los pagos…" />

  const totals = paymentTotals(snapshot.documents)
  const receipts = snapshot.documents.filter((doc) => doc.kind === "comprobante")
  const agreements = snapshot.documents.filter((doc) => doc.kind === "acuerdo" && doc.mode !== "porcentaje")

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Conciliación</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Lo que entró y lo que falta por cuadrar.</h1>
        <p className="mt-3 text-muted-foreground">
          Cada comprobante es un pago recibido. Márcalo conciliado cuando ya lo viste en tu cuenta, y átalo al acuerdo
          que lo originó.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Recibido", totals.received],
          ["Conciliado", totals.reconciled],
          ["Por conciliar", totals.pending],
          ["Esperado en acuerdos", totals.expected],
        ].map(([label, amount]) => (
          <Panel key={label}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 font-serif text-3xl">{formatCLP(Number(amount))}</p>
          </Panel>
        ))}
      </div>
      {receipts.length === 0 ? (
        <Panel>
          <p>Todavía no hay pagos.</p>
          <Link href="/documentos/comprobante" className="mt-3 inline-block text-sm text-primary">
            Generar un comprobante
          </Link>
        </Panel>
      ) : (
        <ul className="grid gap-3">
          {receipts.map((doc) => (
            <li key={doc.id}>
              <Panel className="grid gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Eyebrow>{doc.number}</Eyebrow>
                    <h2 className="mt-1 font-serif text-2xl">{doc.concept}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {doc.payer} pagó a {doc.receiver} · {formatDay(doc.date)} · {doc.method}
                    </p>
                  </div>
                  <p className="font-serif text-2xl">{formatMoney(doc.amount, doc.currency)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="h-10 rounded-lg bg-primary px-3 text-sm text-primary-foreground"
                    onClick={() =>
                      setReceiptState(doc.id, { status: doc.status === "conciliado" ? "pendiente" : "conciliado" })
                    }
                  >
                    {doc.status === "conciliado" ? "Conciliado" : "Marcar conciliado"}
                  </button>
                  <label className="text-sm text-muted-foreground">
                    Acuerdo
                    <select
                      className="ml-2 h-10 rounded-lg border border-input bg-transparent px-2"
                      value={doc.acuerdoId ?? ""}
                      onChange={(event) => setReceiptState(doc.id, { acuerdoId: event.target.value || null })}
                    >
                      <option value="">Sin acuerdo</option>
                      {agreements.map((acuerdo) => (
                        <option key={acuerdo.id} value={acuerdo.id}>
                          {docTitle(acuerdo)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Link href={`/documentos/${doc.id}`} className="text-sm text-primary">
                    Abrir
                  </Link>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
      {totals.expected > 0 ? (
        <p className="text-sm text-muted-foreground">
          Quedan {formatCLP(totals.open)} de las tarifas de los acuerdos sin marcar como conciliadas.
        </p>
      ) : null}
    </div>
  )
}
