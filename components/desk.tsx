"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { docTitle, isSigned } from "@/lib/docs"
import { paymentTotals } from "@/lib/payments"
import { formatCLP } from "@/lib/format"

const DOORS = [
  {
    href: "/documentos",
    kicker: "Documentos",
    title: "Splits, acuerdos y pagos",
    text: "El papel de la sesión, listo para firmar.",
    tone: "bg-[linear-gradient(120deg,#1b6dff_0%,#0b4cad_55%,#1475e1_100%)]",
  },
  {
    href: "/red",
    kicker: "Red",
    title: "Colaboradores y demos",
    text: "Escucha un boceto y marca Liked.",
    tone: "bg-[linear-gradient(120deg,#0e7490_0%,#0f766e_48%,#15803d_100%)]",
  },
]

export function Desk() {
  const { snapshot } = useStore()
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()

  const recent = useMemo(() => {
    if (!snapshot.ready) return []
    return [...snapshot.documents].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 4)
  }, [snapshot.ready, snapshot.documents])

  if (!snapshot.ready) return <Pending label="Abriendo el estudio…" />

  const signed = snapshot.documents.filter(isSigned).length
  const total = snapshot.documents.length
  const progress = total === 0 ? 0 : Math.round((signed / total) * 100)
  const name = snapshot.profile.name.trim() || "Tu estudio"
  const payments = paymentTotals(snapshot.documents)
  const doors = DOORS.filter((door) => `${door.kicker} ${door.title} ${door.text}`.toLowerCase().includes(needle))
  const kept = recent.filter((doc) => docTitle(doc).toLowerCase().includes(needle))

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {doors.map((door) => (
          <Link key={door.href} href={door.href} className={`relative flex min-h-40 flex-col justify-end overflow-hidden rounded-lg p-5 text-white ${door.tone}`}>
            <p className="text-2xl font-extrabold tracking-wide uppercase">{door.kicker}</p>
            <p className="mt-1 max-w-xs text-sm text-white/85">{door.title}</p>
            <span className="mt-4 inline-flex h-9 w-fit items-center rounded-md bg-white/15 px-3 text-sm font-bold">
              Abrir
            </span>
          </Link>
        ))}
      </div>

      <label className="flex h-12 items-center gap-3 rounded-lg border border-border bg-[#0b1822] px-3 text-sm">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar en el estudio"
          className="h-full w-full bg-transparent outline-none placeholder:text-muted-foreground"
        />
      </label>

      <section className="rounded-lg border border-border bg-card px-4 py-4">
        <div className="flex items-center justify-between gap-3 text-sm font-bold">
          <p>{name}</p>
          <p className="text-primary">{progress}%</p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#0f212e]">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,#1b6dff,#3ee0ff,#00e701)]" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {signed} de {total} documentos firmados · {formatCLP(payments.pending)} por conciliar
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-sm font-bold">Seguir con un documento</h2>
          <Link href="/documentos/split" className={buttonVariants({ className: "h-9 px-3" })}>
            Nuevo splitsheet
          </Link>
        </div>
        {kept.length === 0 ? (
          <p className="px-4 pb-4 text-sm text-muted-foreground">Cuando armes un splitsheet, queda aquí para retomarlo.</p>
        ) : (
          <ul>
            {kept.map((doc) => (
              <li key={doc.id} className="border-t border-border">
                <Link href={`/documentos/${doc.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-white/5">
                  <span className="font-semibold">{docTitle(doc)}</span>
                  <span className="text-muted-foreground">{isSigned(doc) ? "Firmado" : "Pendiente"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {snapshot.loadError ? <p className="text-sm text-destructive">{snapshot.loadError}</p> : null}
    </div>
  )
}
