import Link from "next/link"
import { calibrate } from "@/lib/calibrar"
import { plural } from "@/lib/decision"
import type { Decision } from "@/lib/types"
import { Eyebrow, Panel } from "@/components/panel"
import { buttonVariants } from "@/components/ui/button"

export function CalibrationPanel({ decisions, today }: { decisions: Decision[]; today?: string }) {
  const report = calibrate(decisions, today)

  return (
    <div className="max-w-3xl space-y-4">
      <div className="space-y-3">
        {report.lines.map((line) => (
          <p key={line} className="font-serif text-2xl leading-snug text-balance">
            {line}
          </p>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Count label="Sin firma" value={report.open} />
        <Count label="Por revisar" value={report.pendingReview} />
        <Count label="Cerradas" value={report.closed} />
      </div>

      <Panel className="space-y-5">
        <Eyebrow>Seguridad contra acierto</Eyebrow>
        {report.bands.map((band) => {
          const rate = band.n === 0 ? 0 : Math.round((band.hits / band.n) * 100)
          return (
            <div key={band.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span>Seguridad {band.label}</span>
                <span className="text-muted-foreground">
                  {band.n === 0 ? "sin casos" : `${rate}% en ${plural(band.n, "caso", "casos")}`}
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-muted">
                <div className="h-2 rounded-full bg-primary" style={{ width: `${rate}%` }} />
              </div>
            </div>
          )
        })}
        {report.aside > 0 && (
          <p className="text-sm text-muted-foreground">
            {plural(report.aside, "decisión cerrada", "decisiones cerradas")} quedó fuera del porcentaje: al final no era la pregunta.
          </p>
        )}
      </Panel>

      {(report.followed.n > 0 || report.overruled.n > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Count
            label="Seguiste al consejo y acertaste"
            value={report.followed.n === 0 ? "—" : `${report.followed.hits}/${report.followed.n}`}
          />
          <Count
            label="Firmaste contra el consejo y acertaste"
            value={report.overruled.n === 0 ? "—" : `${report.overruled.hits}/${report.overruled.n}`}
          />
        </div>
      )}

      {report.judged === 0 && (
        <Link href="/nueva" className={buttonVariants({ size: "lg", className: "h-11 px-5" })}>
          Firmar una decisión
        </Link>
      )}
    </div>
  )
}

function Count({ label, value }: { label: string; value: number | string }) {
  return (
    <Panel>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-serif text-4xl tabular-nums">{value}</p>
    </Panel>
  )
}
