"use client"

import { useEffect, useState } from "react"
import { Pending } from "@/components/panel"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"

type Status = {
  name: string
  spotify: boolean
  google: boolean
  webpay: boolean
  paypal: boolean
  paypalLive: boolean
  appUrl: boolean
}

const ROWS: { key: keyof Status; label: string; on: string; off: string }[] = [
  { key: "spotify", label: "Spotify", on: "Conectado", off: "Sin credenciales" },
  { key: "google", label: "Google", on: "Conectado", off: "Sin credencial" },
  { key: "webpay", label: "Webpay", on: "Conectado", off: "Sin comercio" },
  { key: "appUrl", label: "Retorno del pago", on: "La dirección pública está puesta", off: "Falta la dirección pública" },
]

export function AdminPanel() {
  const session = useSession()
  const { snapshot } = useStore()
  const [status, setStatus] = useState<Status | null>(null)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    let live = true
    void fetch("/api/admin/status")
      .then(async (response) => {
        if (!live) return
        if (!response.ok) {
          setDenied(true)
          return
        }
        setStatus((await response.json()) as Status)
      })
      .catch(() => {
        if (live) setDenied(true)
      })
    return () => {
      live = false
    }
  }, [])

  if (!denied && !status) return <Pending label="Abriendo el panel…" />
  if (denied || !status) {
    return (
      <div className="max-w-xl">
        <h1 className="text-4xl">Administración</h1>
        <p className="mt-3 text-sm text-muted-foreground">Solo el dueño de Compás entra aquí.</p>
      </div>
    )
  }

  const plan = snapshot.ready ? snapshot.plan : "free"
  const docs = snapshot.ready ? snapshot.documents.length : 0
  const demos = snapshot.ready ? snapshot.profile.demos.length : 0

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl">Administración</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {status.name ? `Hola, ${status.name}. ` : ""}Las cuentas de cada músico viven en su navegador. Aquí ves las conexiones de este despliegue y el estudio de este navegador.
        </p>
      </div>
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-2xl">Conexiones</h2>
        <ul className="mt-4 grid gap-3">
          {ROWS.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 text-sm">
              <span>{row.label}</span>
              <span className={status[row.key] ? "font-bold text-primary" : "text-muted-foreground"}>{status[row.key] ? row.on : row.off}</span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 text-sm">
            <span>PayPal</span>
            <span className={status.paypal ? "font-bold text-primary" : "text-muted-foreground"}>
              {status.paypal ? (status.paypalLive ? "Conectado, modo live" : "Conectado, modo sandbox") : "Sin credenciales"}
            </span>
          </li>
        </ul>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-2xl">Este navegador</h2>
        <ul className="mt-4 grid gap-2 text-sm">
          <li>Cuenta: {session.account?.email || "sin sesión"}</li>
          <li>Plan: {plan === "free" ? "Free" : plan === "studio" ? "Studio" : "VIP"}</li>
          <li>Documentos: {docs}</li>
          <li>Demos: {demos}</li>
        </ul>
      </section>
    </div>
  )
}
