"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Eyebrow } from "@/components/panel"
import { Field } from "@/components/field"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { PARTY_ROLES, equalSplit, sumPercent, validateSplit } from "@/lib/docs"
import { parsePercent } from "@/lib/format"
import { legalName } from "@/lib/identity"
import { pushNotice } from "@/lib/notices"
import { upsertDoc } from "@/lib/store"
import type { SplitParty } from "@/lib/types"

function blankParty(id: string, role: string, percent: number): SplitParty {
  return { id, name: "", alias: "", role, email: "", affiliation: "", publisher: "", percent, signedName: null, signedAt: null }
}

export function SplitForm() {
  const router = useRouter()
  const { snapshot } = useStore()
  const session = useSession()
  const [seeded, setSeeded] = useState(false)
  const [song, setSong] = useState("")
  const [aka, setAka] = useState("")
  const [sheetDate, setSheetDate] = useState("")
  const [parties, setParties] = useState<SplitParty[]>([
    blankParty("p1", "Composición", 50),
    blankParty("p2", "Producción", 50),
  ])
  const [errors, setErrors] = useState<string[]>([])
  const total = sumPercent(parties.map((party) => party.percent))

  useEffect(() => {
    if (!snapshot.ready || seeded) return
    const legal = legalName(snapshot.profile)
    setParties((current) =>
      current.map((party, index) =>
        index === 0
          ? {
              ...party,
              name: legal,
              alias: snapshot.profile.alias,
              email: session.account?.email || "",
              affiliation: snapshot.profile.pro,
            }
          : party,
      ),
    )
    setSeeded(true)
  }, [seeded, session.account?.email, snapshot.profile, snapshot.ready])

  function update(id: string, patch: Partial<SplitParty>) {
    setParties((current) => current.map((party) => (party.id === id ? { ...party, ...patch } : party)))
  }

  function share() {
    const parts = equalSplit(parties.length)
    setParties((current) => current.map((party, index) => ({ ...party, percent: parts[index] ?? 0 })))
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const nextErrors = validateSplit(song, parties)
    setErrors(nextErrors)
    if (nextErrors.length > 0) return
    const id = crypto.randomUUID()
    const blocked = upsertDoc({
      id,
      kind: "split",
      sample: false,
      createdAt: new Date().toISOString(),
      song: song.trim(),
      aka: aka.trim(),
      sheetDate,
      parties: parties.map((party) => ({
        ...party,
        name: party.name.trim(),
        alias: party.alias.trim(),
        email: party.email.trim(),
        affiliation: party.affiliation.trim(),
        publisher: party.publisher.trim(),
      })),
      attachments: [],
    })
    if (blocked) {
      setErrors([blocked])
      return
    }
    const saved = parties.map((party) => ({
      name: party.name.trim(),
      email: party.email.trim(),
      role: party.role,
    }))
    void fetch("/api/mail/obra", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        song: song.trim(),
        date: sheetDate,
        docId: id,
        ownerEmail: session.account?.email || "",
        people: saved,
      }),
    })
      .then(async (response) => {
        if (!response.ok) return
        const payload = (await response.json()) as { notices?: { title: string; body: string; href: string }[] }
        for (const notice of payload.notices ?? []) pushNotice(notice)
      })
      .catch(() => undefined)
    router.push(`/documentos/${id}`)
  }

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-6">
      <div>
        <Eyebrow>Splitsheet</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Reparte la obra.</h1>
        <p className="mt-3 text-muted-foreground">Los porcentajes tienen que sumar 100. Después cada parte anota su nombre.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Obra" htmlFor="song">
          <Input id="song" className="h-11" value={song} onChange={(event) => setSong(event.target.value)} placeholder="Título de la obra" />
        </Field>
        <Field label="Fecha" htmlFor="sheet-date">
          <Input id="sheet-date" className="h-11" type="date" value={sheetDate} onChange={(event) => setSheetDate(event.target.value)} />
        </Field>
      </div>
      <Field label="AKA" htmlFor="aka">
        <Input id="aka" className="h-11" value={aka} onChange={(event) => setAka(event.target.value)} placeholder="Otro título, si lo hay" />
      </Field>
      <div className="grid gap-4">
        {parties.map((party, index) => (
          <fieldset key={party.id} className="grid gap-3 rounded-xl border border-border p-4">
            <legend className="px-1 text-sm text-muted-foreground">Parte {index + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre real" htmlFor={`${party.id}-name`}>
                <Input
                  id={`${party.id}-name`}
                  className="h-11"
                  value={party.name}
                  onChange={(event) => update(party.id, { name: event.target.value })}
                />
              </Field>
              <Field label="Nombre artístico" htmlFor={`${party.id}-alias`}>
                <Input
                  id={`${party.id}-alias`}
                  className="h-11"
                  value={party.alias}
                  onChange={(event) => update(party.id, { alias: event.target.value })}
                />
              </Field>
              <Field label="Rol" htmlFor={`${party.id}-role`}>
                <select
                  id={`${party.id}-role`}
                  className="h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                  value={party.role}
                  onChange={(event) => update(party.id, { role: event.target.value })}
                >
                  {PARTY_ROLES.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              </Field>
              <Field label="Correo" htmlFor={`${party.id}-email`}>
                <Input
                  id={`${party.id}-email`}
                  className="h-11"
                  type="email"
                  value={party.email}
                  onChange={(event) => update(party.id, { email: event.target.value })}
                />
              </Field>
              <Field label="Afiliación" htmlFor={`${party.id}-affiliation`}>
                <Input
                  id={`${party.id}-affiliation`}
                  className="h-11"
                  value={party.affiliation}
                  placeholder="SCD, ASCAP, BMI"
                  onChange={(event) => update(party.id, { affiliation: event.target.value })}
                />
              </Field>
              <Field label="Editorial" htmlFor={`${party.id}-publisher`}>
                <Input
                  id={`${party.id}-publisher`}
                  className="h-11"
                  value={party.publisher}
                  onChange={(event) => update(party.id, { publisher: event.target.value })}
                />
              </Field>
              <Field label="Porcentaje" htmlFor={`${party.id}-percent`}>
                <Input
                  id={`${party.id}-percent`}
                  className="h-11"
                  inputMode="decimal"
                  value={String(party.percent)}
                  onChange={(event) => update(party.id, { percent: parsePercent(event.target.value) })}
                />
              </Field>
            </div>
            {parties.length > 2 ? (
              <button
                type="button"
                className="justify-self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => setParties((current) => current.filter((item) => item.id !== party.id))}
              >
                Quitar esta parte
              </button>
            ) : null}
          </fieldset>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={total === 100 ? "text-sm" : "text-sm text-destructive"}>Total {total}%</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-11" onClick={share}>
            Repartir igual
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() =>
              setParties((current) => [...current, blankParty(crypto.randomUUID(), "Intérprete", 0)])
            }
          >
            Agregar parte
          </Button>
        </div>
      </div>
      {errors.length > 0 ? (
        <ul className="grid gap-1 text-sm text-destructive">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
      <Button type="submit" className="h-11 w-fit px-4">
        Generar splitsheet
      </Button>
    </form>
  )
}
