"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/documentos", label: "Documentos" },
  { href: "/demos", label: "Demos" },
  { href: "/comunidad", label: "Comunidad" },
  { href: "/perfil", label: "Perfil" },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <>
      <header className="no-print border-b border-border/80">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl tracking-tight">
            <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-sans font-semibold text-primary-foreground">
              C
            </span>
            Compás
          </Link>
          <nav className="flex max-w-full gap-x-5 gap-y-2 overflow-x-auto text-sm">
            {LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("shrink-0 text-muted-foreground hover:text-foreground", active && "text-foreground")}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:py-12">{children}</main>
      <footer className="no-print mx-auto w-full max-w-5xl px-5 pt-2 pb-10 text-sm text-muted-foreground">
        Tus documentos, tu perfil y los mensajes que escribes viven en este navegador.
      </footer>
    </>
  )
}
