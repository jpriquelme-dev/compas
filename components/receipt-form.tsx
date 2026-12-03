"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Eyebrow, Pending } from "@/components/panel"
import { Field } from "@/components/field"
import { useStore } from "@/components/use-store"
import { PAY_METHODS, nextReceiptNumber, validateReceipt } from "@/lib/docs"
import { CURRENCIES, parseAmount, todayYMD } from "@/lib/format"
import { upsertDoc } from "@/lib/store"

export function ReceiptForm() {
  const router = useRouter()
  const { snapshot } = useStore()
  const [payer, setPayer] = useState("")
  const [receiver, setReceiver] = useState("")
  const [amount, setAmount] = useState("")
  const [concept, setConcept] = useState("")
  const [method, setMethod] = useState<string>(PAY_METHODS[0])
  const [currency, setCurrency] = useState<string>("CLP")
  const [date, setDate] = useState("")
  const [errors, setErrors] = useState<string[]>([])

  if (!snapshot.ready) return <Pending label="Preparando el comprobante…" />

  const number = nextReceiptNumber(snapshot.documents)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const paidOn = date || todayYMD()
    const input = { payer, receiver, amount: parseAmount(amount), concept, method, date: paidOn }
    const nextErrors = validateReceipt(input)
    setErrors(nextErrors)
    if (nextErrors.length > 0) return
    const id = crypto.randomUUID()
    const blocked = upsertDoc({
      id,
      kind: "comprobante",
      sample: false,
      createdAt: new Date().toISOString(),
      number,
      payer: payer.trim(),
      receiver: receiver.trim(),
      amount: input.amount,
      concept: concept.trim(),
      method,
      currency,
      date: paidOn,
      signedName: null,
      signedAt: null,
      status: "pendiente",
      acuerdoId: null,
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
        <Eyebrow>Comprobante {number}</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Quedó constancia del pago.</h1>
        <p className="mt-3 text-muted-foreground">Quien recibe anota su nombre al final. Imprímelo o guárdalo como PDF.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Quien paga" htmlFor="payer">
          <Input id="payer" className="h-11" value={payer} onChange={(event) => setPayer(event.target.value)} />
        </Field>
        <Field label="Quien recibe" htmlFor="receiver">
          <Input id="receiver" className="h-11" value={receiver} onChange={(event) => setReceiver(event.target.value)} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Field label="Monto" htmlFor="amount">
          <Input id="amount" className="h-11" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <Field label="Moneda" htmlFor="currency">
          <select
            id="currency"
            className="h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Concepto" htmlFor="concept">
        <Input id="concept" className="h-11" value={concept} onChange={(event) => setConcept(event.target.value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Medio" htmlFor="method">
          <select
            id="method"
            className="h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            value={method}
            onChange={(event) => setMethod(event.target.value)}
          >
            {PAY_METHODS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Fecha del pago" htmlFor="date" hint="Si la dejas vacía, usa el día de hoy en Santiago.">
          <div className="flex gap-2">
            <Input id="date" className="h-11" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            <Button type="button" variant="outline" className="h-11" onClick={() => setDate(todayYMD())}>
              Hoy
            </Button>
          </div>
        </Field>
      </div>
      {errors.length > 0 ? (
        <ul className="grid gap-1 text-sm text-destructive">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      <Button type="submit" className="h-11 w-fit px-4">
        Generar comprobante
      </Button>
    </form>
  )
}
