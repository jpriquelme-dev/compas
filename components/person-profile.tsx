"use client"

import { use } from "react"
import Link from "next/link"
import { BeatPlayer } from "@/components/beat-player"
import { SpotifyTrack } from "@/components/spotify-track"
import { Panel, Pending } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { useStore } from "@/components/use-store"
import { PRODUCERS } from "@/lib/catalog"
import { forgetDemo, markDemo, toggleConnection } from "@/lib/store"

export function PersonProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { snapshot } = useStore()
  const person = PRODUCERS.find((item) => item.id === id)
  if (!snapshot.ready) return <Pending label="Abriendo el perfil…" />
  if (!person) {
    return (
      <Panel>
        <p>Ese perfil no está en el directorio.</p>
        <Link href="/red" className="mt-3 inline-block text-sm text-primary">
          Volver a la red
        </Link>
      </Panel>
    )
  }

  const linked = snapshot.connections.includes(person.id)
  const starred = snapshot.likes.includes(person.id)

  return (
    <div className="grid max-w-2xl gap-6">
      <Link href="/red" className="text-sm text-muted-foreground hover:text-foreground">
        Red
      </Link>
      <div className="flex items-center gap-4">
        {person.photo ? (
          <img src={person.photo} alt="" className="size-20 rounded-full object-cover" />
        ) : (
          <span
            className="grid size-16 place-items-center rounded-full font-serif text-2xl text-white"
            style={{ background: `oklch(0.45 0.1 ${person.hue})` }}
          >
            {person.name.slice(0, 1)}
          </span>
        )}
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-muted-foreground">Perfil de muestra</p>
          <h1 className="font-serif text-4xl tracking-tight">{person.name}</h1>
          <p className="text-sm text-muted-foreground">
            {person.role} · {person.city}
          </p>
        </div>
      </div>
      <p>{person.bio}</p>
      <p className="text-sm">{person.genres.join(" · ")}</p>
      <section>
        <h2 className="text-2xl">Destacadas</h2>
        {person.tracks && person.tracks.length > 0 ? (
          <ul className="mt-3 grid gap-3">
            {person.tracks.slice(0, 3).map((track) => (
              <li key={track.id}>
                <SpotifyTrack title={track.title} artist={track.artist} image={track.image} preview={track.preview} spotifyId={track.spotifyId} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-2 grid gap-1 text-sm">
            {person.works.map((work) => (
              <li key={work}>{work}</li>
            ))}
          </ul>
        )}
      </section>
      {person.tracks && person.tracks.length > 0 ? null : <BeatPlayer playerId={person.id} kit={person.kit} label={`Boceto de ${person.name}`} />}
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="h-11" variant={linked ? "outline" : "default"} onClick={() => toggleConnection(person.id)}>
          {linked ? "En tu red" : "Conectar"}
        </Button>
        <Button
          type="button"
          className="h-11"
          variant={starred ? "default" : "outline"}
          onClick={() => (starred ? forgetDemo(person.id) : markDemo(person.id, "like"))}
        >
          {starred ? "Liked" : "Marcar liked"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {person.tracks && person.tracks.length > 0
          ? "La foto y los temas salen del catálogo público de Spotify. El play es un adelanto de treinta segundos."
          : `${person.name.split(" ")[0]} es una persona ficticia del directorio. El boceto es un ritmo de 30 segundos armado en el navegador.`}
      </p>
    </div>
  )
}
