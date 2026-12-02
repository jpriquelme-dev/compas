"use client"

import { useRouter } from "next/navigation"
import { BriefForm } from "@/components/brief-form"
import { Eyebrow } from "@/components/panel"
import { deliberar } from "@/lib/deliberar"
import { upsertDecision } from "@/lib/store"
import type { Brief, Decision } from "@/lib/types"

export function NewDecision() {
  const router = useRouter()

  function create(brief: Brief) {
    const decision: Decision = {
      ...brief,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      council: deliberar(brief),
      signature: null,
      outcome: null,
      postponements: [],
    }
    upsertDecision(decision)
    router.push(`/d/${decision.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Eyebrow>Nuevo brief</Eyebrow>
      <h1 className="mt-3 font-serif text-4xl leading-tight text-balance sm:text-5xl">
        Escribe la decisión antes de pedir opinión.
      </h1>
      <p className="mt-4 mb-8 max-w-xl text-muted-foreground">
        Mientras más concreto el brief, más afilado el consejo. Las voces no salen a buscar datos: usan exactamente esto.
      </p>
      <BriefForm submitLabel="Convocar el consejo" onSubmit={create} />
    </div>
  )
}
