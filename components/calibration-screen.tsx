"use client"

import { CalibrationPanel } from "@/components/calibration-panel"
import { Eyebrow, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { clearDecisions } from "@/lib/store"
import { todayISO } from "@/lib/decision"

export function CalibrationScreen() {
  const { decisions, ready, loadError } = useStore()

  return (
    <div>
      <Eyebrow>Tu registro</Eyebrow>
      <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-tight text-balance sm:text-5xl">
        Cuando dices que estás seguro, ¿cuántas veces lo estás?
      </h1>
      <p className="mt-4 mb-8 max-w-xl text-muted-foreground">
        Entran las decisiones con resultado de acierto o error. Las que todavía están abiertas, y las que al final no eran la pregunta, quedan al margen del porcentaje.
      </p>
      {loadError && (
        <p className="mb-4 text-sm text-primary">
          {loadError}{" "}
          <button type="button" className="underline" onClick={() => clearDecisions()}>
            Borrar el archivo local
          </button>
        </p>
      )}
      {!ready ? <Pending label="Leyendo tus firmas…" /> : <CalibrationPanel decisions={decisions} today={todayISO()} />}
    </div>
  )
}
