import type { Status } from "@/lib/types"
import { cn } from "@/lib/utils"

const LABEL: Record<Status, string> = {
  abierta: "Sin firma",
  firmada: "Firmada",
  "para-revisar": "Toca revisar",
  cerrada: "Cerrada",
}

const TONE: Record<Status, string> = {
  abierta: "border-border text-muted-foreground",
  firmada: "border-oficio/30 bg-oficio/10 text-oficio",
  "para-revisar": "border-primary/30 bg-primary/10 text-primary",
  cerrada: "border-border bg-muted text-foreground",
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-medium", TONE[status])}>
      {LABEL[status]}
    </span>
  )
}
