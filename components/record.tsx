import { formatDate, optionLabel } from "@/lib/decision"
import type { CouncilHelp, Decision, Verdict } from "@/lib/types"
import { Eyebrow, Panel } from "@/components/panel"

const VERDICT: Record<Verdict, string> = {
  acerte: "Acerté",
  "me-equivoque": "Me equivoqué",
  "no-importaba": "No era lo que importaba",
}

const HELP: Record<CouncilHelp, string> = {
  si: "El consejo miró lo que importaba.",
  "en-parte": "El consejo miró una parte.",
  no: "El consejo no miró lo que importaba.",
}

export function SignatureView({ decision }: { decision: Decision }) {
  if (!decision.signature) return null
  const signature = decision.signature
  return (
    <Panel>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Eyebrow>Firma</Eyebrow>
          <h2 className="mt-2 font-serif text-2xl leading-snug">{optionLabel(decision, signature.optionId)}</h2>
        </div>
        <div className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-primary font-serif text-lg text-primary">
          {signature.confidence}
        </div>
      </div>
      <p className="mt-4 font-serif text-xl leading-snug italic">«{signature.because}»</p>
      <p className="mt-3 text-sm text-muted-foreground">Revisión el {formatDate(signature.reviewOn)}.</p>
      {decision.postponements.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
          {decision.postponements.map((item) => (
            <li key={`${item.at}-${item.reviewOn}`}>
              Moviste la revisión al {formatDate(item.reviewOn)}. {item.note}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function OutcomeView({ decision }: { decision: Decision }) {
  if (!decision.outcome) return null
  const outcome = decision.outcome
  return (
    <Panel>
      <Eyebrow>Resultado</Eyebrow>
      <h2 className="mt-2 font-serif text-3xl">{VERDICT[outcome.verdict]}</h2>
      <p className="mt-3 text-sm leading-7 sm:text-base">{outcome.whatHappened}</p>
      <p className="mt-4 font-serif text-xl leading-snug italic">«{outcome.noteToPastSelf}»</p>
      <p className="mt-3 text-sm text-muted-foreground">{HELP[outcome.councilHelp]}</p>
    </Panel>
  )
}
