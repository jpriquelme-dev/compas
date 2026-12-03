"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/field"
import { Pending } from "@/components/panel"
import { CraftPicker, PublicPreview, PublicSwitches } from "@/components/profile-public"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { deleteCurrentAccount, finishExternalSignup, logoutAccount } from "@/lib/auth"
import { displayName, legacyRole } from "@/lib/identity"
import { saveProfile } from "@/lib/store"
import type { Profile } from "@/lib/types"

export function ProfileSetup() {
  const session = useSession()
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo tu perfil…" />
  return <SetupForm initial={snapshot.profile} email={session.account?.email || ""} />
}

function SetupForm({ initial, email }: { initial: Profile; email: string }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState("")

  function patch(partial: Partial<Profile>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const firstName = draft.firstName.trim()
    const lastName = draft.lastName.trim()
    const alias = draft.alias.trim()
    if (firstName.length < 2 || lastName.length < 2) {
      setError("Escribe tu nombre y tu apellido. Van en los documentos.")
      return
    }
    if (draft.roles.length === 0) {
      setError("Elige al menos una categoría.")
      return
    }
    const next: Profile = {
      ...draft,
      firstName,
      lastName,
      alias,
      roles: draft.roles,
      role: legacyRole(draft.roles),
      onboarded: true,
      name: "",
    }
    next.name = displayName(next)
    saveProfile(next)
    finishExternalSignup(next.name)
  }

  return (
    <div className="mx-auto grid min-h-svh max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form onSubmit={submit} className="grid content-start gap-4">
        <p className="mark text-5xl leading-none text-white">Compás</p>
        <h1 className="text-3xl">Completa tu perfil.</h1>
        <p className="text-sm text-muted-foreground">
          {email ? `${email} entra con la cuenta externa.` : "La cuenta externa ya está vinculada."} El nombre real queda en los documentos. El
          artístico es el que puede verse en público.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="setup-first">
            <Input id="setup-first" className="h-11 w-full px-3" autoComplete="given-name" value={draft.firstName} onChange={(event) => patch({ firstName: event.target.value })} />
          </Field>
          <Field label="Apellido" htmlFor="setup-last">
            <Input id="setup-last" className="h-11 w-full px-3" autoComplete="family-name" value={draft.lastName} onChange={(event) => patch({ lastName: event.target.value })} />
          </Field>
        </div>
        <Field label="Alias / nombre artístico" htmlFor="setup-alias">
          <Input id="setup-alias" className="h-11 w-full px-3" value={draft.alias} onChange={(event) => patch({ alias: event.target.value })} />
        </Field>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Categoría</p>
          <CraftPicker roles={draft.roles} onChange={(roles) => patch({ roles })} />
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Qué se ve en tu perfil público</p>
          <PublicSwitches value={draft.publicProfile} onChange={(publicProfile) => patch({ publicProfile })} />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className="h-11">
            Entrar al estudio
          </Button>
          <Button type="button" variant="outline" className="h-11" onClick={() => logoutAccount()}>
            Salir
          </Button>
          <Button type="button" variant="ghost" className="h-11" onClick={() => deleteCurrentAccount()}>
            Borrar esta cuenta
          </Button>
        </div>
      </form>
      <PublicPreview profile={{ ...draft, name: displayName({ ...draft, name: draft.name }), role: legacyRole(draft.roles) }} />
    </div>
  )
}
