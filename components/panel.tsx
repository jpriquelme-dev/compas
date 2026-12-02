import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-border bg-card px-5 py-5 sm:px-6", className)}>
      {children}
    </section>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">{children}</p>
}

export function Pending({ label }: { label: string }) {
  return (
    <div className="max-w-3xl" aria-busy="true">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-6 space-y-3">
        <div className="h-8 w-2/3 rounded-md bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-40 rounded-xl bg-muted" />
      </div>
    </div>
  )
}
