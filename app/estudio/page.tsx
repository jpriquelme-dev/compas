import type { Metadata } from "next"
import Link from "next/link"
import { BriefView } from "@/components/brief-view"
import { CouncilView } from "@/components/council-view"
import { Eyebrow, Panel } from "@/components/panel"
import { OutcomeView, SignatureView } from "@/components/record"
import { StatusPill } from "@/components/status-pill"
import { buttonVariants } from "@/components/ui/button"
import { statusOf } from "@/lib/decision"
import { ESTUDIO } from "@/lib/estudio"

export const metadata: Metadata = {
  title: "Caso",
}

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Panel className="bg-accent/50">
        <Eyebrow>Caso de estudio</Eyebrow>
        <p className="mt-3 text-sm leading-6">
          Está escrito para mostrar el loop completo: consejo, firma y resultado. No entra en tu calibración. Cuando convocas la tuya, las voces aplican el protocolo a tu brief y a nada más.
        </p>
      </Panel>
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill status={statusOf(ESTUDIO, "2026-12-02")} />
        <span className="text-sm text-muted-foreground">Santiago, segundo semestre de 2026</span>
      </div>
      <h1 className="font-serif text-4xl leading-tight text-balance sm:text-5xl">{ESTUDIO.title}</h1>
      <BriefView decision={ESTUDIO} />
      {ESTUDIO.council && <CouncilView council={ESTUDIO.council} options={ESTUDIO.options} />}
      <SignatureView decision={ESTUDIO} />
      <OutcomeView decision={ESTUDIO} />
      <Link href="/nueva" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
        Escribir la mía
      </Link>
    </div>
  )
}
