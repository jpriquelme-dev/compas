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

export function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState("")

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
      if (cancelled || !host.current || !window.google?.accounts.id) return
      window.google.accounts.id.initialize({
        client_id: config.clientId,
        callback: async (response) => {
          const check = await fetch("/api/auth/google", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ credential: response.credential }),
          })
          const body = (await check.json()) as { sub?: string; email?: string; name?: string; error?: string }
          if (!check.ok || !body.sub || !body.email) {
            onError(body.error || "Google no pudo entrar.")
            return
          }
          const message = await loginWithGoogle({ sub: body.sub, email: body.email, name: body.name || body.email })
          if (message) onError(message)
        },
      })
      host.current.innerHTML = ""
      window.google.accounts.id.renderButton(host.current, { theme: "filled_black", size: "large", width: 320, text: "continue_with" })
    }
    void mount()
    return () => {
      cancelled = true
    }
  }, [onError])

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div ref={host} className="google-slot w-full" />
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  )
}
