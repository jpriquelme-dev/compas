"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { claimPlayback, onPlayback } from "@/lib/playback"
import { embedSrc, safeCover, safePreview } from "@/lib/spotify"
import type { SpotifyKind } from "@/lib/types"

export function SpotifyTrack({
  title,
  artist,
  image,
  preview,
  spotifyId,
  kind = "track",
}: {
  title: string
  artist: string
  image?: string
  preview?: string
  spotifyId: string
  kind?: SpotifyKind
}) {
  const cover = safeCover(image)
  const clip = safePreview(preview)
  const playerId = `spotify-${spotifyId}`
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [embed, setEmbed] = useState(false)

  function stop() {
    audio.current?.pause()
    setPlaying(false)
    setEmbed(false)
  }

  useEffect(() => onPlayback((id) => {
    if (id !== playerId) stop()
  }), [playerId])

  function toggle() {
    claimPlayback(playerId)
    if (clip) {
      if (!audio.current) {
        const element = new Audio(clip)
        element.onended = () => setPlaying(false)
        audio.current = element
      }
      if (playing) {
        audio.current.pause()
        setPlaying(false)
        return
      }
      void audio.current.play()
      setPlaying(true)
      return
    }
    setEmbed((open) => !open)
    setPlaying((on) => !on)
  }

  return (
    <div className="grid gap-2">
      <div className="flex w-full min-w-0 items-center gap-3">
        {cover ? (
          <img src={cover} alt="" className="size-14 shrink-0 rounded-md object-cover" />
        ) : (
          <span className="size-14 shrink-0 rounded-md bg-[#242c32]" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{title}</p>
          {artist ? <p className="truncate text-xs text-muted-foreground">{artist}</p> : null}
        </div>
        <button
          type="button"
          aria-label={playing ? `Pausar ${title}` : `Reproducir ${title}`}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#12171b]"
          onClick={toggle}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
      </div>
      {embed ? (
        <iframe
          title={title}
          src={embedSrc({ kind, id: spotifyId })}
          width="100%"
          height={kind === "track" ? 152 : 352}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="rounded-lg"
        />
      ) : null}
    </div>
  )
}
