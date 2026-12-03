"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { FileText, Home, LogOut, MessagesSquare, UserRound, Users, Wallet } from "lucide-react"
import { LoginScreen } from "@/components/login-screen"
import { Pending } from "@/components/panel"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { logoutAccount } from "@/lib/auth"
import { formatCLP } from "@/lib/format"
import { paymentTotals } from "@/lib/payments"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Inicio", icon: Home, exact: true },
  { href: "/documentos", label: "Documentos", icon: FileText },
  { href: "/pagos", label: "Pagos", icon: Wallet },
  { href: "/red", label: "Red", icon: Users },
  { href: "/comunidad", label: "Comunidad", icon: MessagesSquare },
  { href: "/perfil", label: "Perfil", icon: UserRound },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const session = useSession()
  const { snapshot } = useStore()

  if (!session.ready) return <Pending label="Abriendo Compás…" />
  if (!session.account) return <LoginScreen />

  const initial = session.account.name.slice(0, 1).toUpperCase()
  const pending = snapshot.ready ? formatCLP(paymentTotals(snapshot.documents).pending) : ""

  return (
    <div className="app-frame min-h-svh">
      <aside className="no-print fixed inset-y-0 left-0 z-20 flex w-16 flex-col items-center gap-1 border-r border-sidebar-border bg-sidebar py-3">
        <nav className="flex flex-1 flex-col items-center gap-1" aria-label="Secciones">
          {LINKS.map((link) => {
            const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`)
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-label={link.label}
                aria-current={active ? "page" : undefined}
                title={link.label}
                className={cn(
                  "grid size-11 place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-white",
                  active && "bg-sidebar-accent text-white",
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} />
              </Link>
            )
          })}
        </nav>
        <button
          type="button"
          title="Salir"
          aria-label="Salir"
          className="grid size-11 place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
          onClick={() => logoutAccount()}
        >
          <LogOut className="size-5" strokeWidth={1.75} />
        </button>
      </aside>
      <div className="flex min-h-svh flex-col pl-16">
        <header className="no-print sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-border bg-[#0f212e] px-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-5">
          <span className="hidden sm:block" />
          <Link href="/" className="mark shrink-0 text-[1.7rem] leading-none text-white sm:text-center sm:text-4xl">
            Compás
          </Link>
          <div className="flex items-center justify-end gap-2">
            <Link
              href="/pagos"
              title="Por conciliar"
              className="inline-flex h-9 items-center gap-2 rounded-full bg-[#0b1822] px-2.5 text-sm font-bold text-white"
            >
              <span className="size-2.5 rounded-full bg-primary" />
              <span className="max-w-28 truncate">{pending || "CLP 0"}</span>
            </Link>
            <Link
              href="/perfil"
              aria-label="Perfil"
              className="grid size-9 place-items-center rounded-full bg-[#2f4553] text-sm font-bold"
            >
              {initial}
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        <footer className="no-print mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 pt-2 pb-8 text-sm text-muted-foreground sm:px-6">
          <p>Tu estudio queda en este navegador, en la cuenta {session.account.email}.</p>
          <Link href="/roadmap" className="hover:text-white">
            Hoja de ruta
          </Link>
        </footer>
      </div>
    </div>
  )
}
