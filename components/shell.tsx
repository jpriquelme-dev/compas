"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useSyncExternalStore, type ReactNode } from "react"
import { Bell, CircleHelp, CreditCard, FileText, Flame, Home, Link2, LogOut, MessagesSquare, PanelLeft, Shield, UserRound, Users, Wallet } from "lucide-react"
import { LoginScreen } from "@/components/login-screen"
import { ProfileSetup } from "@/components/profile-setup"
import { Pending } from "@/components/panel"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { useOwner } from "@/components/use-owner"
import { logoutAccount } from "@/lib/auth"
import { setPlan } from "@/lib/store"
import { getNotices, getServerNotices, subscribeNotices } from "@/lib/notices"
import { cn } from "@/lib/utils"

const NAV_KEY = "compas.nav.open"
const navListeners = new Set<() => void>()

function readNav(): boolean {
  const saved = localStorage.getItem(NAV_KEY)
  if (saved === "1" || saved === "0") return saved === "1"
  return window.matchMedia("(min-width: 1024px)").matches
}

function subscribeNav(listener: () => void) {
  navListeners.add(listener)
  return () => navListeners.delete(listener)
}

function writeNav(open: boolean) {
  localStorage.setItem(NAV_KEY, open ? "1" : "0")
  for (const listener of navListeners) listener()
}

const LINKS = [
  { href: "/", label: "Inicio", icon: Home, exact: true },
  { href: "/descubre", label: "Descubre", icon: Flame },
  { href: "/documentos", label: "Documentos", icon: FileText },
  { href: "/pagos", label: "Pagos", icon: Wallet },
  { href: "/red", label: "Red", icon: Users },
  { href: "/comunidad", label: "Comunidad", icon: MessagesSquare },
  { href: "/enlaces", label: "Enlaces", icon: Link2 },
  { href: "/perfil", label: "Perfil", icon: UserRound },
  { href: "/suscripcion", label: "Suscripción", icon: CreditCard },
  { href: "/ayuda", label: "Ayuda", icon: CircleHelp },
]

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const session = useSession()
  const { snapshot } = useStore()
  const open = useSyncExternalStore(subscribeNav, readNav, () => false)
  const owner = useOwner()
  const links = owner ? [...LINKS, { href: "/admin", label: "Administración", icon: Shield, exact: false }] : LINKS

  function toggleNav() {
    writeNav(!open)
  }

  const signing = pathname.startsWith("/firmar")
  useEffect(() => {
    if (!session.account) return
    let live = true
    void fetch("/api/billing/plan")
      .then(async (response) => {
        if (!response.ok || !live) return
        const body = (await response.json()) as { plan?: string }
        if (body.plan === "studio" || body.plan === "vip") setPlan(body.plan)
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [session.account])
  const notices = useSyncExternalStore(subscribeNotices, getNotices, getServerNotices)
  const unread = notices.filter((notice) => !notice.read).length
  if (!session.ready) return <Pending label="Abriendo Compás…" />
  if (signing && !session.account) {
    return <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
  }
  if (!session.account) return <LoginScreen />
  if (session.account.needsProfile && !signing) return <ProfileSetup />

  const accent = snapshot.ready && snapshot.plan === "vip" ? snapshot.accent : ""
  const deck = pathname === "/descubre" || pathname.startsWith("/descubre/")

  return (
    <div className="app-frame min-h-svh" style={accent ? { ["--primary" as string]: accent } : undefined}>
      {open ? (
        <button type="button" aria-label="Cerrar menú" className="no-print fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={toggleNav} />
      ) : null}
      <aside
        className={cn(
          "no-print fixed top-16 bottom-0 left-0 z-30 flex w-56 flex-col overflow-y-auto bg-sidebar py-4 transition-transform",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Secciones">
          {links.map((link) => {
            const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`)
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  if (window.matchMedia("(max-width: 1023px)").matches) writeNav(false)
                }}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-md px-3 text-[#c9d2d9] transition-colors hover:text-white",
                  active && "bg-[#242c32] text-white",
                )}
              >
                <Icon className="size-[22px] shrink-0" strokeWidth={1.5} />
                <span className="text-sm font-bold">{link.label}</span>
              </Link>
            )
          })}
        </nav>
        <button
          type="button"
          className="mx-3 flex h-11 items-center gap-3 rounded-md px-3 text-[#c9d2d9] hover:text-white"
          onClick={() => logoutAccount()}
        >
          <LogOut className="size-[22px]" strokeWidth={1.5} />
          <span className="text-sm font-bold">Salir</span>
        </button>
      </aside>
      <header className="no-print sticky top-0 z-40 flex h-16 w-full items-center bg-[#191f24] px-3">
          <button
            type="button"
            aria-label={open ? "Ocultar menú" : "Mostrar menú"}
            aria-expanded={open}
            className="grid size-10 place-items-center text-[#c9d2d9] hover:text-white"
            onClick={toggleNav}
          >
            <PanelLeft className="size-[22px]" strokeWidth={1.5} />
          </button>
          <Link href="/" className="mark absolute left-1/2 -translate-x-1/2 text-4xl leading-none text-white">
            Compás
          </Link>
          <Link
            href="/avisos"
            aria-label={unread ? `${unread} avisos` : "Avisos"}
            title="Avisos"
            className="relative ml-auto grid size-10 place-items-center text-[#c9d2d9] hover:text-white"
          >
            <Bell className="size-[22px]" strokeWidth={1.5} />
            {unread ? (
              <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {unread}
              </span>
            ) : null}
          </Link>
          <Link
            href="/perfil"
            aria-label="Perfil"
            title="Perfil"
            className="grid size-10 place-items-center text-[#c9d2d9] hover:text-white"
          >
            <UserRound className="size-[22px]" strokeWidth={1.5} />
          </Link>
      </header>
      <div className={cn("flex min-h-[calc(100svh-4rem)] flex-col", open && "lg:pl-56")}>
        <main className={deck ? "flex-1" : "mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6"}>
          <div key={pathname} className="page-in">
            {children}
          </div>
        </main>
        {deck ? null : (
          <footer className="no-print mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 pt-2 pb-8 text-sm text-muted-foreground sm:px-6">
            <p>Tu estudio queda en este navegador, en la cuenta {session.account.email}.</p>
            <Link href="/roadmap" className="hover:text-white">
              Hoja de ruta
            </Link>
          </footer>
        )}
      </div>
    </div>
  )
}
