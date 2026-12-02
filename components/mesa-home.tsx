"use client"

import Link from "next/link"
import { calibrate } from "@/lib/calibrar"
import { formatDate, plural, sortDecisions, statusOf, todayISO } from "@/lib/decision"
import { ESTUDIO, estudioResumen } from "@/lib/estudio"
import { clearDecisions } from "@/lib/store"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { StatusPill } from "@/components/status-pill"
import { useStore } from "@/components/use-store"
import { buttonVariants } from "@/components/ui/button"

const MANDATES = [
  { name: "Oficio", text: "Mira si la opción se puede hacer, y deshacer, dentro del plazo." },
  { name: "Duda", text: "Busca la premisa que, si es falsa, tira la firma." },
  { name: "Otro", text: "Habla por quien vive el resultado y no redactó el brief." },
]

export function MesaHome() {
  const { decisions, ready, loadError } = useStore()
  const today = todayISO()
  const ordered = sortDecisions(decisions, today)
  const report = calibrate(decisions, today)

  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <Eyebrow>Protocolo de decisión</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl leading-[1.05] text-balance sm:text-6xl">
          Firma la decisión. Vuelve cuando ya se puede juzgar.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
          Tres mandatos leen tu brief y dejan el desacuerdo a la vista. Tú firmas una opción, con una frase y una fecha. Cuando el plazo se cumple, anotas el resultado. Ahí empieza a verse si tu seguridad decía la verdad.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {MANDATES.map((mandate, index) => (
          <Panel key={mandate.name}>
            <p className="text-xs tracking-[0.16em] text-muted-foreground">0{index + 1}</p>
            <h2 className="mt-2 font-serif text-2xl">{mandate.name}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{mandate.text}</p>
          </Panel>
        ))}
      </section>

      {loadError && (
        <Panel className="flex flex-wrap items-center justify-between gap-3 border-primary/40">
          <p className="text-sm">{loadError}</p>
          <button type="button" className="text-sm font-medium text-primary underline-offset-4 hover:underline" onClick={() => clearDecisions()}>
            Borrar el archivo local
          </button>
        </Panel>
      )}

      <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <div>
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="font-serif text-3xl">Tu mesa</h2>
            {ready && report.judged > 0 && (
              <Link href="/calibracion" className="text-sm text-muted-foreground hover:text-foreground">
                {report.hits} de {plural(report.judged, "acierto", "aciertos")}
              </Link>
            )}
          </div>
          {!ready ? (
            <Pending label="Abriendo tu mesa…" />
          ) : ordered.length === 0 ? (
            <Panel>
              <p className="font-serif text-2xl leading-snug">Todavía no hay una firma en este navegador.</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Una decisión abierta no enseña nada. Cuenta la que tiene fecha de revisión y, después, un resultado.
              </p>
              <Link href="/nueva" className={`${buttonVariants({ size: "lg", className: "mt-5 h-11 px-5" })}`}>
                Escribir la primera
              </Link>
            </Panel>
          ) : (
            <ul className="space-y-3">
              {ordered.map((decision) => {
                const status = statusOf(decision, today)
                return (
                  <li key={decision.id}>
                    <Link href={`/d/${decision.id}`} className="block rounded-xl border border-border bg-card px-5 py-4 transition-colors hover:border-primary/50">
                      <div className="flex items-center justify-between gap-3">
                        <StatusPill status={status} />
                        <span className="text-sm text-muted-foreground">
                          {decision.signature ? formatDate(decision.signature.reviewOn) : `${decision.horizonDays} días`}
                        </span>
                      </div>
                      <h3 className="mt-3 font-serif text-2xl leading-tight">{decision.title}</h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                        {decision.signature
                          ? `${decision.signature.confidence}% de seguridad. ${decision.signature.because}`
                          : decision.stakes}
                      </p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <Panel className="lg:sticky lg:top-6">
          <Eyebrow>Caso ya cerrado</Eyebrow>
          <h2 className="mt-3 font-serif text-2xl leading-snug">{ESTUDIO.title}</h2>
          <p className="mt-3 text-sm leading-6">{estudioResumen}</p>
          <Link href="/estudio" className="mt-4 inline-block text-sm font-medium text-primary">
            Leer el caso
          </Link>
        </Panel>
      </section>

      <section className="max-w-3xl">
        <Eyebrow>El loop</Eyebrow>
        <ol className="mt-4 space-y-3 text-sm leading-6 sm:text-base">
          <li>El consejo termina en una firma con tu nombre, una frase y una fecha.</li>
          <li>El plazo obliga a mirar lo que pasó, no lo que sonaba bien el día uno.</li>
          <li>Tu historial de aciertos queda en este navegador y se puede calibrar.</li>
        </ol>
      </section>
    </div>
  )
}
