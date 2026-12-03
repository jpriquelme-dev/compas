"use client"

import { useEffect, useRef, useState } from "react"
import { loginWithGoogle } from "@/lib/auth"

type GoogleId = {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  )
}

export function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState("")
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function mount() {
      const config = (await fetch("/api/auth/google").then((response) => response.json())) as { clientId?: string | null }
      if (cancelled) return
      if (!config.clientId) {
        setNote("Google se activa cuando la app tiene su cliente OAuth.")
        return
      }
      await new Promise<void>((resolve) => {
        if (window.google?.accounts.id) {
          resolve()
          return
        }
        const script = document.createElement("script")
        script.src = "https://accounts.google.com/gsi/client"
        script.async = true
        script.onload = () => resolve()
        script.onerror = () => resolve()
        document.head.appendChild(script)
      })
      if (cancelled || !host.current || !window.google?.accounts.id) {
        if (!cancelled && !window.google?.accounts.id) setNote("No pude cargar el botón de Google.")
        return
      }
      window.google.accounts.id.initialize({
        client_id: config.clientId,
        callback: async (response) => {
          try {
            if (!response.credential) {
              onError("Google cerró sin devolver la cuenta. Revisa que el origen de esta página esté autorizado.")
              return
            }
            const check = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ credential: response.credential }),
            })
            const body = (await check.json()) as { sub?: string; email?: string; name?: string; givenName?: string; familyName?: string; error?: string }
            if (!check.ok || !body.sub || !body.email) {
              onError(body.error || "Google no pudo entrar.")
              return
            }
            const message = await loginWithGoogle({
              sub: body.sub,
              email: body.email,
              name: body.name || body.email,
              givenName: body.givenName || "",
              familyName: body.familyName || "",
            })
            if (message) onError(message)
          } catch {
            onError("No pude cerrar el ingreso con Google.")
          }
        },
      })
      host.current.innerHTML = ""
      const width = Math.max(200, Math.round(host.current.clientWidth))
      window.google.accounts.id.renderButton(host.current, { theme: "filled_black", size: "large", width, text: "continue_with" })
      setReady(true)
    }
    void mount()
    return () => {
      cancelled = true
    }
  }, [onError])

  if (note) {
    return <p className="text-center text-xs text-muted-foreground">{note}</p>
  }

  return (
    <div className="relative mx-auto h-11 w-full max-w-xs">
      <span className="pointer-events-none flex h-11 items-center justify-center gap-2 rounded-md bg-[#242c32] text-sm font-bold text-white">
        <GoogleMark />
        Continuar con Google
      </span>
      <div ref={host} className={`google-hit absolute inset-0 overflow-hidden ${ready ? "" : "pointer-events-none"}`} />
    </div>
  )
}
