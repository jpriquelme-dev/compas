"use client"

import { useEffect, useState } from "react"
import { loginWithSpotify } from "@/lib/auth"

export function SpotifyButton({ onError }: { onError: (message: string) => void }) {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    let live = true
    void fetch("/api/spotify/session")
      .then((response) => response.json())
      .then(async (body: { enabled?: boolean; profile?: { id: string; email: string; name: string } | null; error?: string | null }) => {
        if (!live) return
        setEnabled(Boolean(body.enabled))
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
    <a href="/api/spotify/start" className="mx-auto inline-flex h-11 w-full max-w-xs items-center justify-center rounded-md bg-[#1db954] text-sm font-bold text-[#0c1216]">
      Continuar con Spotify
    </a>
  )
}
