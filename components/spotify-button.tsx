"use client"

import { useEffect, useState } from "react"
import { loginWithSpotify } from "@/lib/auth"

export function SpotifyButton({ onError }: { onError: (message: string) => void }) {
  const [enabled, setEnabled] = useState(false)
  const [redirect, setRedirect] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void fetch("/api/spotify/session")
      .then((response) => response.json())
      .then(async (body: { enabled?: boolean; redirect?: string | null; profile?: { id: string; email: string; name: string } | null; error?: string | null }) => {
        if (!live) return
        setEnabled(Boolean(body.enabled))
        setRedirect(body.redirect || null)
        if (body.error) onError(body.error)
        if (body.profile) {
          const message = await loginWithSpotify(body.profile)
          if (message) onError(message)
        }
      })
      .catch(() => {
        if (live) onError("No pude preguntar a Spotify.")
      })
    return () => {
      live = false
    }
  }, [onError])

  if (!enabled) {
    return <p className="text-center text-xs text-muted-foreground">Spotify se activa cuando la app tiene su cliente OAuth.</p>
  }

  return (
    <div className="grid justify-items-center gap-2 text-center">
      <a href="/api/spotify/start" className="inline-flex h-11 w-full max-w-xs items-center justify-center rounded-md bg-[#1db954] text-sm font-bold text-[#0c1216]">
        Continuar con Spotify
      </a>
      {redirect ? <p className="text-xs text-muted-foreground">En el panel de Spotify, la Redirect URI es {redirect}</p> : null}
    </div>
  )
}
