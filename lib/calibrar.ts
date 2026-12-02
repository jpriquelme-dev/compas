import { plural, statusOf } from "@/lib/decision"
import type { Decision } from "@/lib/types"

export type Band = {
  label: string
  n: number
  hits: number
}

export type Calibration = {
  judged: number
  hits: number
  misses: number
  aside: number
  pendingReview: number
  open: number
  signed: number
  closed: number
  bands: Band[]
  meanHit: number | null
  meanMiss: number | null
  followed: { n: number; hits: number }
  overruled: { n: number; hits: number }
  lines: string[]
}

const BANDS: { label: string; min: number; max: number }[] = [
  { label: "Menos de 50", min: 0, max: 49 },
  { label: "50–64", min: 50, max: 64 },
  { label: "65–79", min: 65, max: 79 },
  { label: "80–100", min: 80, max: 100 },
]

export function councilCall(decision: Decision): string | null {
  if (!decision.council) return null
  const counts = new Map<string, number>()
  for (const memo of decision.council.memos) {
    if (!memo.leansToward) continue
    counts.set(memo.leansToward, (counts.get(memo.leansToward) ?? 0) + 1)
  }
  let best: string | null = null
  let bestCount = 0
  for (const [id, count] of counts) {
    if (count > bestCount) {
      best = id
      bestCount = count
    }
  }
  return bestCount >= 2 ? best : null
}

export function calibrate(decisions: Decision[], today?: string): Calibration {
  let open = 0
  let signed = 0
  let pendingReview = 0
  let closed = 0
  let aside = 0
  const judged = decisions.filter((decision) => {
    const status = statusOf(decision, today)
    if (status === "abierta") open += 1
    if (status === "firmada") signed += 1
    if (status === "para-revisar") pendingReview += 1
    if (status === "cerrada") closed += 1
    if (decision.outcome?.verdict === "no-importaba") aside += 1
    return decision.outcome?.verdict === "acerte" || decision.outcome?.verdict === "me-equivoque"
  })

  const hits = judged.filter((decision) => decision.outcome?.verdict === "acerte")
  const misses = judged.filter((decision) => decision.outcome?.verdict === "me-equivoque")
  const bands = BANDS.map((band) => {
    const inBand = judged.filter((decision) => {
      const confidence = decision.signature?.confidence ?? -1
      return confidence >= band.min && confidence <= band.max
    })
    return {
      label: band.label,
      n: inBand.length,
      hits: inBand.filter((decision) => decision.outcome?.verdict === "acerte").length,
    }
  })

  const followed = tally(judged, (decision) => {
    const call = councilCall(decision)
    return call !== null && decision.signature?.optionId === call
  })
  const overruled = tally(judged, (decision) => {
    const call = councilCall(decision)
    return call !== null && decision.signature?.optionId !== call
  })

  return {
    judged: judged.length,
    hits: hits.length,
    misses: misses.length,
    aside,
    pendingReview,
    open,
    signed,
    closed,
    bands,
    meanHit: meanConfidence(hits),
    meanMiss: meanConfidence(misses),
    followed,
    overruled,
    lines: narrative({
      judged: judged.length,
      hits: hits.length,
      misses: misses.length,
      meanHit: meanConfidence(hits),
      meanMiss: meanConfidence(misses),
      followed,
      overruled,
    }),
  }
}

function tally(decisions: Decision[], include: (decision: Decision) => boolean): { n: number; hits: number } {
  const picked = decisions.filter(include)
  return {
    n: picked.length,
    hits: picked.filter((decision) => decision.outcome?.verdict === "acerte").length,
  }
}

function meanConfidence(decisions: Decision[]): number | null {
  if (decisions.length === 0) return null
  const total = decisions.reduce((sum, decision) => sum + (decision.signature?.confidence ?? 0), 0)
  return Math.round(total / decisions.length)
}

function narrative(input: {
  judged: number
  hits: number
  misses: number
  meanHit: number | null
  meanMiss: number | null
  followed: { n: number; hits: number }
  overruled: { n: number; hits: number }
}): string[] {
  if (input.judged === 0) {
    return ["Todavía no hay un resultado que se pueda calificar. Una decisión cerrada enseña más que diez consejos."]
  }

  const lines = [`En ${plural(input.judged, "decisión juzgable", "decisiones juzgables")}, acertaste ${input.hits}.`]

  if (input.misses > 0 && input.meanHit !== null && input.meanMiss !== null) {
    lines.push(`Cuando aciertas, tu seguridad media es ${input.meanHit}%. Cuando fallas, ${input.meanMiss}%.`)
    if (input.meanMiss > input.meanHit) {
      lines.push("La seguridad sube en las que pierdes. Ese es el dato que vale la pena mirar.")
    } else if (input.meanHit > input.meanMiss) {
      lines.push("Tu seguridad, por ahora, distingue el acierto del error.")
    }
  } else if (input.misses === 0) {
    lines.push("Todavía no hay un error registrado. La calibración empieza cuando aparece el primero.")
  }

  if (input.followed.n > 0) {
    lines.push(`Seguiste al consejo en ${plural(input.followed.n, "decisión", "decisiones")} y acertaste ${input.followed.hits}.`)
  }
  if (input.overruled.n > 0) {
    lines.push(`Firmaste contra el consejo en ${plural(input.overruled.n, "decisión", "decisiones")} y acertaste ${input.overruled.hits}.`)
  }
  if (input.judged < 3) {
    lines.push("Tres resultados empiezan a ser un patrón. Hasta entonces, cada caso queda como registro.")
  }
  return lines
}
