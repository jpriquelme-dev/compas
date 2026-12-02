import type { Council, Option, Role } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Eyebrow, Panel } from "@/components/panel"

const TONE: Record<Role, string> = {
  oficio: "border-oficio",
  duda: "border-duda",
  otro: "border-otro",
}

const NAME: Record<Role, string> = {
  oficio: "text-oficio",
  duda: "text-duda",
  otro: "text-otro",
}

export function CouncilView({ council, options }: { council: Council; options: Option[] }) {
  return (
    <div className="space-y-4">
      {council.gaps.length > 0 && (
        <Panel className="bg-accent/40">
          <Eyebrow>Lo que el brief no dice</Eyebrow>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {council.gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel>
        <Eyebrow>El desacuerdo</Eyebrow>
        <p className="mt-3 font-serif text-2xl leading-snug text-balance">{council.tension}</p>
      </Panel>

      <div className="space-y-4">
        {council.memos.map((memo, index) => {
          const lean = options.find((option) => option.id === memo.leansToward)?.label ?? memo.leanLabel
          return (
            <article key={memo.role} className={cn("rounded-xl border border-border border-l-4 bg-card px-5 py-5 sm:px-6", TONE[memo.role])}>
              <div className="flex items-baseline justify-between gap-4">
                <p className={cn("font-serif text-2xl", NAME[memo.role])}>{memo.name}</p>
                <p className="text-xs tracking-[0.16em] text-muted-foreground">0{index + 1}</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{memo.mandate}</p>
              <p className="mt-4 font-serif text-xl leading-snug italic">{memo.stance}</p>
              <p className="mt-3 text-sm leading-7 sm:text-base">{memo.body}</p>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                <span className="font-medium text-foreground">Premisa. </span>
                {memo.assumption}
              </p>
              <p className="mt-4 rounded-lg bg-background px-4 py-3 text-sm leading-6">
                <span className="font-medium">Te deja esta pregunta. </span>
                {memo.question}
              </p>
              <p className="mt-4 text-sm">
                <span className="text-muted-foreground">Se inclina por </span>
                <span className="font-medium">{lean}</span>
              </p>
            </article>
          )
        })}
      </div>

      <Panel>
        <Eyebrow>Pre-mortem</Eyebrow>
        <p className="mt-3 text-sm leading-7 sm:text-base">{council.preMortem}</p>
      </Panel>
    </div>
  )
}
