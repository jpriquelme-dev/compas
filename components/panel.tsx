import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-xl border border-border bg-card px-5 py-5 sm:px-6", className)}>{children}</section>
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">{children}</p>
}

export function Pending({ label }: { label: string }) {
  return (
    <div aria-busy="true">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-4 h-24 rounded-xl bg-muted" />
    </div>
  )
}
