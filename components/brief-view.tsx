import type { Decision } from "@/lib/types"
import { Eyebrow, Panel } from "@/components/panel"

export function BriefView({ decision }: { decision: Decision }) {
  return (
    <Panel className="space-y-5">
      <div>
        <Eyebrow>Contexto</Eyebrow>
        <p className="mt-2 text-sm leading-7 sm:text-base">{decision.context}</p>
      </div>
      <div>
        <Eyebrow>En juego</Eyebrow>
        <p className="mt-2 text-sm leading-7 sm:text-base">{decision.stakes}</p>
      </div>
      <div>
        <Eyebrow>Opciones</Eyebrow>
        <ol className="mt-2 space-y-2 text-sm leading-6 sm:text-base">
          {decision.options.map((option, index) => (
            <li key={option.id}>
              <span className="mr-2 text-muted-foreground">0{index + 1}</span>
              {option.label}
            </li>
          ))}
        </ol>
      </div>
      <div>
        <Eyebrow>No se negocia</Eyebrow>
        <p className="mt-2 text-sm leading-7 sm:text-base">{decision.constraints}</p>
      </div>
      <div>
        <Eyebrow>Un buen resultado</Eyebrow>
        <p className="mt-2 text-sm leading-7 sm:text-base">{decision.goodLooksLike}</p>
      </div>
      <p className="text-sm text-muted-foreground">Plazo para juzgarla: {decision.horizonDays} días.</p>
    </Panel>
  )
}
