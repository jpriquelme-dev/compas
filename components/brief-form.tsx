"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Brief, Option } from "@/lib/types"

const fieldClass = "h-11 px-3 md:text-base"

export function BriefForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<Brief>
  submitLabel: string
  onSubmit: (brief: Brief) => void
  onCancel?: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? "")
  const [context, setContext] = useState(initial?.context ?? "")
  const [stakes, setStakes] = useState(initial?.stakes ?? "")
  const [options, setOptions] = useState<Option[]>(
    initial?.options?.length
      ? initial.options
      : [
          { id: "nueva-1", label: "" },
          { id: "nueva-2", label: "" },
        ],
  )
  const [constraints, setConstraints] = useState(initial?.constraints ?? "")
  const [goodLooksLike, setGoodLooksLike] = useState(initial?.goodLooksLike ?? "")
  const [horizonDays, setHorizonDays] = useState(initial?.horizonDays ?? 30)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function updateOption(id: string, label: string) {
    setOptions((current) => current.map((option) => (option.id === id ? { ...option, label } : option)))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const brief: Brief = {
      title: title.trim(),
      context: context.trim(),
      stakes: stakes.trim(),
      options: options.map((option) => ({ ...option, label: option.label.trim() })).filter((option) => option.label),
      constraints: constraints.trim(),
      goodLooksLike: goodLooksLike.trim(),
      horizonDays: Number(horizonDays),
    }
    const nextErrors = validateBrief(brief, options)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const first = ["title", "context", "stakes", "options", "constraints", "goodLooksLike", "horizonDays"].find(
        (key) => nextErrors[key],
      )
      if (first) document.getElementById(first)?.focus()
      return
    }
    onSubmit(brief)
  }

  return (
    <form onSubmit={submit} autoComplete="off" className="space-y-6" noValidate>
      <Field id="title" label="Qué estás decidiendo" error={errors.title} hint="Una frase que puedas leer en voz alta.">
        <Input
          id="title"
          value={title}
          maxLength={140}
          aria-invalid={Boolean(errors.title)}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="¿Apago el canal o contrato a alguien?"
          className={fieldClass}
        />
      </Field>

      <Field id="context" label="El contexto que solo tú tienes" error={errors.context} hint="Qué pasó, qué números tienes y qué ya intentaste.">
        <Textarea
          id="context"
          value={context}
          maxLength={4000}
          aria-invalid={Boolean(errors.context)}
          onChange={(event) => setContext(event.target.value)}
          className="min-h-36 md:text-base"
        />
      </Field>

      <Field id="stakes" label="Qué está en juego" error={errors.stakes}>
        <Textarea
          id="stakes"
          value={stakes}
          maxLength={1000}
          aria-invalid={Boolean(errors.stakes)}
          onChange={(event) => setStakes(event.target.value)}
          className="min-h-24 md:text-base"
        />
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Opciones</legend>
        <p className="text-sm text-muted-foreground">Cada opción es una acción, no un eslogan. Entre dos y cuatro.</p>
        {options.map((option, index) => (
          <div key={option.id} className="flex items-center gap-2">
            <Label htmlFor={index === 0 ? "options" : option.id} className="sr-only">
              Opción {index + 1}
            </Label>
            <Input
              id={index === 0 ? "options" : option.id}
              value={option.label}
              maxLength={200}
              aria-invalid={Boolean(errors.options)}
              onChange={(event) => updateOption(option.id, event.target.value)}
              placeholder={index === 0 ? "Acotar el canal a horario de oficina" : "Contratar a una persona junior"}
              className={fieldClass}
            />
            {options.length > 2 && (
              <Button type="button" variant="outline" className="h-11" onClick={() => setOptions((current) => current.filter((item) => item.id !== option.id))}>
                Quitar
              </Button>
            )}
          </div>
        ))}
        {options.length < 4 && (
          <Button
            type="button"
            variant="outline"
            className="h-10"
            onClick={() => setOptions((current) => [...current, { id: crypto.randomUUID(), label: "" }])}
          >
            Agregar opción
          </Button>
        )}
        {errors.options && <p className="text-sm text-primary">{errors.options}</p>}
      </fieldset>

      <Field id="constraints" label="Qué no se negocia" error={errors.constraints}>
        <Textarea
          id="constraints"
          value={constraints}
          maxLength={1000}
          aria-invalid={Boolean(errors.constraints)}
          onChange={(event) => setConstraints(event.target.value)}
          className="min-h-24 md:text-base"
        />
      </Field>

      <Field id="goodLooksLike" label="Cómo se ve un buen resultado" error={errors.goodLooksLike}>
        <Textarea
          id="goodLooksLike"
          value={goodLooksLike}
          maxLength={1000}
          aria-invalid={Boolean(errors.goodLooksLike)}
          onChange={(event) => setGoodLooksLike(event.target.value)}
          className="min-h-24 md:text-base"
        />
      </Field>

      <Field id="horizonDays" label="En cuántos días se puede juzgar" error={errors.horizonDays} hint="El plazo en el que vuelves a mirar el resultado.">
        <Input
          id="horizonDays"
          type="number"
          min={7}
          max={365}
          value={horizonDays}
          aria-invalid={Boolean(errors.horizonDays)}
          onChange={(event) => setHorizonDays(Number(event.target.value))}
          className={`${fieldClass} max-w-32`}
        />
      </Field>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" className="h-11 px-5">
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" size="lg" className="h-11 px-5" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-primary">
          {error}
        </p>
      )}
    </div>
  )
}

function validateBrief(brief: Brief, rawOptions: Option[]): Record<string, string> {
  const errors: Record<string, string> = {}
  if (brief.title.length < 8) errors.title = "Escribe la decisión en una frase que puedas leer en voz alta."
  if (brief.context.length < 40) errors.context = "Agrega el dato que ya tienes. Con menos de una frase, el consejo queda ciego."
  if (brief.stakes.length < 20) errors.stakes = "Escribe qué se pierde si sale mal."
  const written = rawOptions.map((option) => option.label.trim()).filter(Boolean)
  if (written.length < 2) errors.options = "Hacen falta al menos dos opciones."
  else if (written.some((label) => label.length < 8)) errors.options = "Cada opción tiene que ser una acción, no una palabra."
  if (brief.constraints.length < 20) errors.constraints = "Escribe lo que no se puede negociar."
  if (brief.goodLooksLike.length < 20) errors.goodLooksLike = "Describe el buen resultado en concreto."
  if (!Number.isFinite(brief.horizonDays) || brief.horizonDays < 7 || brief.horizonDays > 365) {
    errors.horizonDays = "El plazo va entre 7 y 365 días."
  }
  return errors
}
