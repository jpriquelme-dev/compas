"use client"

import { useState, type FormEvent } from "react"
import { addDays, todayISO } from "@/lib/decision"
import { upsertDecision } from "@/lib/store"
import type { CouncilHelp, Decision, Verdict } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Eyebrow, Panel } from "@/components/panel"

const VERDICTS: { id: Verdict; label: string; hint: string }[] = [
  { id: "acerte", label: "Acerté", hint: "La opción firmada era la que había que tomar." },
  { id: "me-equivoque", label: "Me equivoqué", hint: "Con lo que sé ahora, habría firmado otra cosa." },
  { id: "no-importaba", label: "No era la pregunta", hint: "El resultado enseñó que la decisión era otra." },
]

const HELP: { id: CouncilHelp; label: string }[] = [
  { id: "si", label: "Sí" },
  { id: "en-parte", label: "En parte" },
  { id: "no", label: "No" },
]

export function SignatureForm({ decision }: { decision: Decision }) {
  const earliest = addDays(todayISO(), 1)
  const suggested = addDays(todayISO(), decision.horizonDays)
  const [optionId, setOptionId] = useState(decision.options[0]?.id ?? "")
  const [because, setBecause] = useState("")
  const [confidence, setConfidence] = useState(70)
  const [reviewOn, setReviewOn] = useState(suggested < earliest ? earliest : suggested)
  const [error, setError] = useState("")

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!optionId) {
      setError("Elige la opción que vas a firmar.")
      return
    }
    if (because.trim().length < 20) {
      setError("La firma necesita una frase. Por qué esta, y no otra.")
      return
    }
    if (reviewOn < earliest) {
      setError("La revisión tiene que ser un día futuro.")
      return
    }
    setError("")
    upsertDecision({
      ...decision,
      signature: {
        optionId,
        because: because.trim(),
        confidence,
        reviewOn,
        signedAt: new Date().toISOString(),
      },
    })
  }

  return (
    <Panel>
      <Eyebrow>Tu firma</Eyebrow>
      <h2 className="mt-2 font-serif text-3xl">La decisión queda a tu nombre.</h2>
      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        <div role="radiogroup" aria-label="Opción que firmas" className="space-y-2">
          {decision.options.map((option) => {
            const selected = option.id === optionId
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setOptionId(option.id)}
                className={`w-full rounded-lg border px-4 py-3 text-left text-sm leading-6 transition-colors ${
                  selected ? "border-primary bg-primary/5" : "border-border hover:border-foreground/30"
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <div className="space-y-2">
          <Label htmlFor="because">Porque</Label>
          <Textarea
            id="because"
            value={because}
            maxLength={500}
            onChange={(event) => setBecause(event.target.value)}
            placeholder="Una frase. La razón por la que esta opción, hoy."
            className="min-h-24 md:text-base"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="confidence">Seguridad</Label>
            <span className="font-serif text-4xl tabular-nums">{confidence}%</span>
          </div>
          <input
            id="confidence"
            type="range"
            min={30}
            max={100}
            step={1}
            value={confidence}
            onChange={(event) => setConfidence(Number(event.target.value))}
            aria-valuemin={30}
            aria-valuemax={100}
            aria-valuenow={confidence}
            aria-valuetext={`${confidence} por ciento de seguridad`}
            className="w-full accent-primary"
          />
          <p className="text-sm text-muted-foreground">{confidenceCopy(confidence)}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="reviewOn">Volver a mirar el</Label>
          <Input
            id="reviewOn"
            type="date"
            min={earliest}
            value={reviewOn}
            onChange={(event) => setReviewOn(event.target.value)}
            className="h-11 max-w-52 px-3 md:text-base"
          />
        </div>

        {error && <p className="text-sm text-primary">{error}</p>}
        <Button type="submit" size="lg" className="h-11 px-5">
          Firmar
        </Button>
      </form>
    </Panel>
  )
}

export function OutcomeForm({ decision }: { decision: Decision }) {
  const [mode, setMode] = useState<"juzgar" | "pronto">("juzgar")
  const [verdict, setVerdict] = useState<Verdict | "">("")
  const [whatHappened, setWhatHappened] = useState("")
  const [note, setNote] = useState("")
  const [help, setHelp] = useState<CouncilHelp | "">("")
  const [nextDate, setNextDate] = useState(addDays(todayISO(), 14))
  const [error, setError] = useState("")
  const earliest = addDays(todayISO(), 1)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!decision.signature) return
    if (mode === "pronto") {
      if (note.trim().length < 10) {
        setError("Escribe qué falta ver antes de juzgar.")
        return
      }
      if (nextDate < earliest) {
        setError("La nueva fecha tiene que ser futura.")
        return
      }
      setError("")
      upsertDecision({
        ...decision,
        signature: { ...decision.signature, reviewOn: nextDate },
        postponements: [
          ...decision.postponements,
          { at: new Date().toISOString(), note: note.trim(), reviewOn: nextDate },
        ],
      })
      return
    }
    if (!verdict) {
      setError("Elige qué pasó con la firma.")
      return
    }
    if (whatHappened.trim().length < 20) {
      setError("Cuenta qué pasó, con el dato que ahora tienes.")
      return
    }
    if (note.trim().length < 10) {
      setError("Déjale una frase a la persona que firmó.")
      return
    }
    if (!help) {
      setError("Di si el consejo miró lo que importaba.")
      return
    }
    setError("")
    upsertDecision({
      ...decision,
      outcome: {
        recordedAt: new Date().toISOString(),
        whatHappened: whatHappened.trim(),
        verdict,
        noteToPastSelf: note.trim(),
        councilHelp: help,
      },
    })
  }

  return (
    <Panel>
      <Eyebrow>El plazo</Eyebrow>
      <h2 className="mt-2 font-serif text-3xl">Qué pasó de verdad.</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant={mode === "juzgar" ? "default" : "outline"} className="h-10" onClick={() => setMode("juzgar")}>
          Ya se puede juzgar
        </Button>
        <Button type="button" variant={mode === "pronto" ? "default" : "outline"} className="h-10" onClick={() => setMode("pronto")}>
          Todavía es pronto
        </Button>
      </div>
      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        {mode === "juzgar" ? (
          <>
            <div className="grid gap-2">
              {VERDICTS.map((item) => {
                const selected = verdict === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setVerdict(item.id)}
                    className={`rounded-lg border px-4 py-3 text-left ${selected ? "border-primary bg-primary/5" : "border-border"}`}
                  >
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{item.hint}</span>
                  </button>
                )
              })}
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatHappened">Qué pasó</Label>
              <Textarea id="whatHappened" value={whatHappened} maxLength={2000} onChange={(event) => setWhatHappened(event.target.value)} className="min-h-28 md:text-base" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Una frase para quien firmó</Label>
              <Textarea id="note" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} className="min-h-20 md:text-base" />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">¿El consejo miró lo que importaba?</legend>
              <div className="flex flex-wrap gap-2">
                {HELP.map((item) => (
                  <Button key={item.id} type="button" variant={help === item.id ? "default" : "outline"} className="h-10" onClick={() => setHelp(item.id)}>
                    {item.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="soon">Qué falta ver</Label>
              <Textarea id="soon" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} className="min-h-20 md:text-base" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nextDate">Nueva fecha</Label>
              <Input id="nextDate" type="date" min={earliest} value={nextDate} onChange={(event) => setNextDate(event.target.value)} className="h-11 max-w-52 px-3 md:text-base" />
            </div>
          </>
        )}
        {error && <p className="text-sm text-primary">{error}</p>}
        <Button type="submit" size="lg" className="h-11 px-5">
          {mode === "juzgar" ? "Anotar el resultado" : "Mover la revisión"}
        </Button>
      </form>
    </Panel>
  )
}

function confidenceCopy(confidence: number): string {
  if (confidence < 50) return "Con esto dejas constancia de una duda. Igual puede firmarse."
  if (confidence < 70) return "Seguridad a medias. El plazo importa más que el discurso."
  if (confidence < 85) return "Bastante seguro. Si fallas aquí, la calibración lo va a mostrar."
  return "Casi certeza. Úsala en pocas firmas."
}
