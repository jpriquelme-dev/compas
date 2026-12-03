"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { CircleHelp, CreditCard, FileText, Flame, Home, LogOut, MessagesSquare, UserRound, Users, Wallet } from "lucide-react"
import { LoginScreen } from "@/components/login-screen"
import { Pending } from "@/components/panel"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { logoutAccount } from "@/lib/auth"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Inicio", icon: Home, exact: true },
  { href: "/descubre", label: "Descubre", icon: Flame },
  { href: "/documentos", label: "Documentos", icon: FileText },
  { href: "/pagos", label: "Pagos", icon: Wallet },
  { href: "/red", label: "Red", icon: Users },
  { href: "/comunidad", label: "Comunidad", icon: MessagesSquare },
  { href: "/perfil", label: "Perfil", icon: UserRound },
  { href: "/suscripcion", label: "Suscripción", icon: CreditCard },
  { href: "/ayuda", label: "Ayuda", icon: CircleHelp },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const session = useSession()
  const { snapshot } = useStore()

  if (!session.ready) return <Pending label="Abriendo Compás…" />
  if (!session.account) return <LoginScreen />

  const accent = snapshot.ready && snapshot.plan === "vip" ? snapshot.accent : ""

  return (
    <div className="app-frame min-h-svh" style={accent ? { ["--primary" as string]: accent } : undefined}>
      <aside className="no-print fixed inset-y-0 left-0 z-20 flex w-16 flex-col items-center overflow-y-auto bg-sidebar py-4">
        <nav className="flex flex-1 flex-col items-center gap-2" aria-label="Secciones">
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
                  "grid size-10 place-items-center rounded-md text-[#c9d2d9] hover:text-white",
                  active && "bg-[#242c32] text-white",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={1.5} />
              </Link>
            )
          })}
        </nav>
        <button
          type="button"
          title="Salir"
          aria-label="Salir"
          className="grid size-10 place-items-center rounded-md text-[#c9d2d9] hover:text-white"
          onClick={() => logoutAccount()}
        >
          <LogOut className="size-[22px]" strokeWidth={1.5} />
        </button>
      </aside>
      <div className="flex min-h-svh flex-col pl-16">
        <header className="no-print sticky top-0 z-10 flex h-16 items-center justify-center bg-[#191f24] px-4">
          <Link href="/" className="mark text-4xl leading-none text-white">
            Compás
          </Link>
          <Link
            href="/perfil"
            aria-label="Perfil"
            title="Perfil"
            className="absolute right-4 grid size-10 place-items-center text-[#c9d2d9] hover:text-white"
          >
            <UserRound className="size-[22px]" strokeWidth={1.5} />
          </Link>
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
