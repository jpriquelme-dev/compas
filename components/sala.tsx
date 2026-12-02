"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { use, useState } from "react"
import { BriefForm } from "@/components/brief-form"
import { BriefView } from "@/components/brief-view"
import { OutcomeForm, SignatureForm } from "@/components/commit-forms"
import { CouncilView } from "@/components/council-view"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { OutcomeView, SignatureView } from "@/components/record"
import { StatusPill } from "@/components/status-pill"
import { useStore } from "@/components/use-store"
import { Button } from "@/components/ui/button"
import { formatDate, statusOf, todayISO } from "@/lib/decision"
import { briefHash, deliberar } from "@/lib/deliberar"
import { deleteDecision, upsertDecision } from "@/lib/store"
import type { Brief, Decision } from "@/lib/types"

export function Sala({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { decisions, ready } = useStore()
  const decision = decisions.find((item) => item.id === id)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [recording, setRecording] = useState(false)

  if (!ready) return <Pending label="Abriendo la sala…" />
  if (!decision) {
    return (
      <div className="max-w-3xl">
        <h1 className="font-serif text-4xl leading-tight text-balance">Esta decisión no está en este navegador.</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Si la firmaste en otro dispositivo, aquí no aparece. Cada mesa vive en el navegador donde se escribió.
        </p>
        <Link href="/" className="mt-6 inline-block text-sm font-medium text-primary">
          Volver a la mesa
        </Link>
      </div>
    )
  }

  const current: Decision = decision
  const status = statusOf(current, todayISO())
  const stale = Boolean(current.council && current.council.briefHash !== briefHash(current))

  function saveBrief(brief: Brief) {
    upsertDecision({ ...current, ...brief })
    setEditing(false)
  }

  function reconvene() {
    upsertDecision({ ...current, council: deliberar(current) })
  }

  function remove() {
    deleteDecision(current.id)
    router.push("/")
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          Mesa
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusPill status={status} />
          <span className="text-sm text-muted-foreground">Abierta el {formatDate(todayISO(new Date(decision.createdAt)))}</span>
        </div>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-balance sm:text-5xl">{decision.title}</h1>
      </div>

      {editing ? (
        <BriefForm initial={decision} submitLabel="Guardar brief" onSubmit={saveBrief} onCancel={() => setEditing(false)} />
      ) : (
        <>
          <BriefView decision={decision} />
          {!decision.signature && (
            <Button type="button" variant="outline" className="h-10" onClick={() => setEditing(true)}>
              Editar brief
            </Button>
          )}
        </>
      )}

      {decision.signature && (
        <p className="text-sm text-muted-foreground">La firma congela el brief. Si la pregunta cambió, es otra decisión.</p>
      )}

      {stale && !decision.signature && (
        <div className="rounded-xl border border-primary/40 bg-primary/5 px-5 py-4 text-sm leading-6">
          Cambiaste el brief después del consejo. Las voces de abajo hablan de la versión anterior.
          <div className="mt-3">
            <Button type="button" className="h-10" onClick={reconvene}>
              Volver a convocar
            </Button>
          </div>
        </div>
      )}

      {!decision.council && (
        <Button type="button" className="h-11" onClick={reconvene}>
          Convocar el consejo
        </Button>
      )}

      {decision.council && (
        <>
          <p className="text-sm leading-6 text-muted-foreground">
            Protocolo Quórum. Tres mandatos, este brief, y ninguna información de afuera. La firma y el resultado son tuyos.
          </p>
          <CouncilView council={decision.council} options={decision.options} />
        </>
      )}

      {!decision.signature && decision.council && !stale && <SignatureForm decision={decision} />}
      {decision.signature && <SignatureView decision={decision} />}
      {decision.signature && !decision.outcome && (status === "para-revisar" || recording) && <OutcomeForm decision={current} />}
      {decision.signature && !decision.outcome && status !== "para-revisar" && !recording && (
        <Panel>
          <Eyebrow>Revisión</Eyebrow>
          <p className="mt-2 font-serif text-2xl leading-snug">
            Vuelves el {formatDate(decision.signature.reviewOn)}.
          </p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Si el resultado ya se ve, puedes anotarlo antes de esa fecha.
          </p>
          <Button type="button" className="mt-4 h-11" onClick={() => setRecording(true)}>
            Anotar el resultado
          </Button>
        </Panel>
      )}
      {decision.outcome && <OutcomeView decision={decision} />}

      <div className="border-t border-border pt-6">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm">¿Borrar esta decisión de este navegador?</p>
            <Button type="button" variant="destructive" className="h-10" onClick={remove}>
              Borrar
            </Button>
            <Button type="button" variant="outline" className="h-10" onClick={() => setConfirming(false)}>
              Conservar
            </Button>
          </div>
        ) : (
          <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => setConfirming(true)}>
            Borrar decisión
          </button>
        )}
      </div>
    </div>
  )
}
