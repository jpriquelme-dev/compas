"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Mesa" },
  { href: "/estudio", label: "Caso" },
  { href: "/calibracion", label: "Calibración" },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <>
      <header className="border-b border-border/80">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl tracking-tight">
            <span className="grid size-7 place-items-center rounded-full border border-primary font-serif text-xs text-primary">
              Q
            </span>
            Quórum
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {LINKS.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-muted-foreground transition-colors hover:text-foreground",
                    active && "text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
            <Link href="/nueva" className={buttonVariants({ size: "lg", className: "h-9 px-3.5" })}>
              Nueva decisión
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:py-12">{children}</main>
      <footer className="mx-auto w-full max-w-5xl px-5 pt-4 pb-10 text-sm text-muted-foreground">
        Tus decisiones viven en este navegador. Quórum no tiene cuenta ni servidor.
      </footer>
    </>
  )
}
