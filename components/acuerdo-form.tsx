"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Eyebrow } from "@/components/panel"
import { Field } from "@/components/field"
import { useStore } from "@/components/use-store"
import { modeLabel, validateAcuerdo } from "@/lib/docs"
import { parseAmount, parsePercent } from "@/lib/format"
import { legalName } from "@/lib/identity"
import { upsertDoc } from "@/lib/store"
import type { PayMode } from "@/lib/types"

const MODES: PayMode[] = ["fee", "porcentaje", "ambos"]

export function AcuerdoForm() {
  const router = useRouter()
  const { snapshot } = useStore()
  const [seeded, setSeeded] = useState(false)
  const [title, setTitle] = useState("")
  const [client, setClient] = useState("")
  const [clientAlias, setClientAlias] = useState("")
  const [worker, setWorker] = useState("")
  const [workerAlias, setWorkerAlias] = useState("")
  const [mode, setMode] = useState<PayMode>("ambos")
  const [fee, setFee] = useState("")
  const [percent, setPercent] = useState("")
  const [percentOf, setPercentOf] = useState("las regalías del master")
  const [scope, setScope] = useState("")
  const [deliverables, setDeliverables] = useState("")
  const [due, setDue] = useState("")
  const [errors, setErrors] = useState<string[]>([])
  useEffect(() => {
    if (!snapshot.ready || seeded) return
    setWorker(legalName(snapshot.profile))
    setWorkerAlias(snapshot.profile.alias)
    setSeeded(true)
  }, [seeded, snapshot.profile, snapshot.ready])

  const showFee = mode === "fee" || mode === "ambos"
  const showPercent = mode === "porcentaje" || mode === "ambos"

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const input = {
      title,
      client,
      worker,
      mode,
      fee: showFee ? parseAmount(fee) : 0,
      percent: showPercent ? parsePercent(percent) : 0,
      percentOf: showPercent ? percentOf : "",
      scope,
      deliverables,
      due,
    }
    const nextErrors = validateAcuerdo(input)
    setErrors(nextErrors)
    if (nextErrors.length > 0) return
    const id = crypto.randomUUID()
    const blocked = upsertDoc({
      id,
      kind: "acuerdo",
      sample: false,
      createdAt: new Date().toISOString(),
      title: title.trim(),
      client: client.trim(),
      clientAlias: clientAlias.trim(),
      worker: worker.trim(),
      workerAlias: workerAlias.trim(),
      mode,
      fee: input.fee,
      percent: input.percent,
      percentOf: percentOf.trim(),
      scope: scope.trim(),
      deliverables: deliverables.trim(),
      due,
      clientSignedName: null,
      clientSignedAt: null,
      workerSignedName: null,
      workerSignedAt: null,
      attachments: [],
    })
    if (blocked) {
      setErrors([blocked])
      return
    }
    router.push(`/documentos/${id}`)
  }

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6">
      <div>
        <Eyebrow>Acuerdo de trabajo</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Tarifa, porcentaje, o las dos.</h1>
        <p className="mt-3 text-muted-foreground">
          Quien encarga y quien produce dejan el alcance, la entrega y cómo se paga.
        </p>
      </div>
      <Field label="Encargo" htmlFor="title">
        <Input id="title" className="h-11" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Producción del tema" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Quien encarga, nombre real" htmlFor="client">
          <Input id="client" className="h-11" value={client} onChange={(event) => setClient(event.target.value)} />
        </Field>
        <Field label="Quien encarga, nombre artístico" htmlFor="client-alias">
          <Input id="client-alias" className="h-11" value={clientAlias} onChange={(event) => setClientAlias(event.target.value)} />
        </Field>
        <Field label="Quien hace el trabajo, nombre real" htmlFor="worker">
          <Input id="worker" className="h-11" value={worker} onChange={(event) => setWorker(event.target.value)} />
        </Field>
        <Field label="Quien hace el trabajo, nombre artístico" htmlFor="worker-alias">
          <Input id="worker-alias" className="h-11" value={workerAlias} onChange={(event) => setWorkerAlias(event.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {MODES.map((item) => (
          <Button
            key={item}
            type="button"
            variant={mode === item ? "default" : "outline"}
            className="h-11"
            aria-pressed={mode === item}
            onClick={() => setMode(item)}
          >
            {modeLabel(item)}
          </Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {showFee ? (
          <Field label="Tarifa fija" htmlFor="fee" hint="Pesos chilenos, sin puntos.">
            <Input id="fee" className="h-11" inputMode="numeric" value={fee} onChange={(event) => setFee(event.target.value)} />
          </Field>
        ) : null}
        {showPercent ? (
          <Field label="Porcentaje" htmlFor="percent">
            <Input
              id="percent"
              className="h-11"
              inputMode="decimal"
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
            />
          </Field>
        ) : null}
      </div>
      {showPercent ? (
        <Field label="El porcentaje se calcula sobre" htmlFor="percentOf">
          <Input id="percentOf" className="h-11" value={percentOf} onChange={(event) => setPercentOf(event.target.value)} />
        </Field>
      ) : null}
      <Field label="Alcance" htmlFor="scope">
        <Textarea id="scope" value={scope} onChange={(event) => setScope(event.target.value)} />
      </Field>
      <Field label="Qué se entrega" htmlFor="deliverables">
        <Textarea id="deliverables" value={deliverables} onChange={(event) => setDeliverables(event.target.value)} />
      </Field>
      <Field label="Fecha de entrega" htmlFor="due">
        <Input id="due" className="h-11" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
      </Field>
      {errors.length > 0 ? (
        <ul className="grid gap-1 text-sm text-destructive">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      <Button type="submit" className="h-11 w-fit px-4">
        Generar acuerdo
      </Button>
    </form>
  )
}
