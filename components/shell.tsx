"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { LoginScreen } from "@/components/login-screen"
import { Pending } from "@/components/panel"
import { useSession } from "@/components/use-session"
import { logoutAccount } from "@/lib/auth"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/documentos", label: "Documentos" },
  { href: "/pagos", label: "Pagos" },
  { href: "/red", label: "Red" },
  { href: "/comunidad", label: "Comunidad" },
  { href: "/perfil", label: "Perfil" },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const session = useSession()

  if (!session.ready) return <Pending label="Abriendo Compás…" />
  if (!session.account) return <LoginScreen />

  const initial = session.account.name.slice(0, 1).toUpperCase()

  return (
    <>
      <header className="no-print border-b border-border/80">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl tracking-tight">
            <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-sans font-semibold text-primary-foreground">
              {initial}
            </span>
            Compás
          </Link>
          <nav className="flex max-w-full items-center gap-x-3 overflow-x-auto text-sm whitespace-nowrap sm:gap-x-5">
            {LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("text-muted-foreground hover:text-foreground", active && "text-foreground")}
                >
                  {link.label}
                </Link>
              )
            })}
            <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => logoutAccount()}>
              Salir
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:py-12">{children}</main>
      <footer className="no-print mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 pt-2 pb-10 text-sm text-muted-foreground">
        <p>Tu estudio queda en este navegador, en la cuenta {session.account.email}.</p>
        <Link href="/roadmap" className="hover:text-foreground">
          Hoja de ruta
        </Link>
      </footer>
    </>
  )
}
