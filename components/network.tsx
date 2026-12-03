"use client"

import { useState } from "react"
import Link from "next/link"
import { BeatPlayer } from "@/components/beat-player"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/components/use-store"
import { PRODUCERS } from "@/lib/catalog"
import { GENEROS } from "@/lib/genres"
import { formatWhen } from "@/lib/format"
import { addNote, forgetDemo, markDemo, toggleConnection } from "@/lib/store"

export function Network() {
  const { snapshot } = useStore()
  const [genre, setGenre] = useState("Todos")
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [likeError, setLikeError] = useState("")
  if (!snapshot.ready) return <Pending label="Abriendo la red…" />

  const people = PRODUCERS.filter((person) => genre === "Todos" || person.genres.includes(genre))
  const connected = PRODUCERS.filter((person) => snapshot.connections.includes(person.id))
  const liked = PRODUCERS.filter((person) => snapshot.likes.includes(person.id))

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Red</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Con quién puedes armar la siguiente sesión.</h1>
        <p className="mt-3 text-muted-foreground">Conectas, dejas una nota de trabajo y marcas Liked. El directorio está vacío.</p>
      </div>
      <section className="grid gap-3">
        <h2 className="text-2xl">Liked</h2>
        {likeError ? <p className="text-sm text-destructive">{likeError}</p> : null}
        {liked.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cuando marques Liked en un perfil, queda en este apartado.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {liked.map((person) => (
              <li key={person.id}>
                <Link href={`/red/${person.id}`} className="inline-flex h-10 items-center rounded-full border border-border px-3 text-sm">
                  {person.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por género">
        {["Todos", ...GENEROS].map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={genre === item}
            className={
              genre === item
                ? "h-10 rounded-full bg-primary px-3 text-sm text-primary-foreground"
                : "h-10 rounded-full border border-border px-3 text-sm text-muted-foreground"
            }
            onClick={() => setGenre(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {people.length === 0 ? (
        <Panel>
          <p className="font-medium">Todavía no hay perfiles.</p>
        </Panel>
      ) : null}
      <ul className="grid gap-3 lg:grid-cols-2">
        {people.map((person) => {
          const linked = snapshot.connections.includes(person.id)
          const starred = snapshot.likes.includes(person.id)
          const notes = snapshot.notes.filter((note) => note.personId === person.id)
          return (
            <li key={person.id}>
              <Panel className="grid gap-3">
                <div className="flex items-center gap-3">
                  {person.photo ? (
                    <img src={person.photo} alt="" className="size-12 rounded-full object-cover" />
                  ) : (
                    <span
                      className="grid size-12 place-items-center rounded-full font-serif text-lg text-white"
                      style={{ background: `oklch(0.45 0.1 ${person.hue})` }}
                    >
                      {person.name.slice(0, 1)}
                    </span>
                  )}
                  <div>
                    <Link href={`/red/${person.id}`} className="font-serif text-2xl hover:underline">
                      {person.name}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {person.role} · {person.city}
                    </p>
                  </div>
                </div>
                <p className="text-sm">{person.genres.join(" · ")}</p>
                <p className="text-sm text-muted-foreground">{person.bio}</p>
                <p className="text-sm">Obras: {person.works.join(", ")}</p>
                <BeatPlayer playerId={person.id} kit={person.kit} label={`Boceto de ${person.name}`} />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant={linked ? "outline" : "default"} className="h-11" onClick={() => toggleConnection(person.id)}>
                    {linked ? "En tu red" : "Conectar"}
                  </Button>
                  <Button
                    type="button"
                    variant={starred ? "default" : "outline"}
                    className="h-11"
                    onClick={() => {
                    const message = starred ? (forgetDemo(person.id), "") : markDemo(person.id, "like")
                    setLikeError(message || "")
                  }}
                  >
                    {starred ? "Liked" : "Marcar liked"}
                  </Button>
                </div>
                {linked ? (
                  <form
                    className="grid gap-2"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const body = (drafts[person.id] || "").trim()
                      if (body.length < 2) return
                      addNote({ id: crypto.randomUUID(), personId: person.id, body, createdAt: new Date().toISOString() })
                      setDrafts((current) => ({ ...current, [person.id]: "" }))
                    }}
                  >
                    <Textarea
                      value={drafts[person.id] || ""}
                      placeholder="Nota de trabajo: fecha, tema, qué necesitas."
                      onChange={(event) => setDrafts((current) => ({ ...current, [person.id]: event.target.value }))}
                    />
                    <Button type="submit" variant="outline" className="h-10 w-fit">
                      Guardar nota
                    </Button>
                    {notes.map((note) => (
                      <p key={note.id} className="text-sm text-muted-foreground">
                        {note.body} · {formatWhen(note.createdAt)}
                      </p>
                    ))}
                  </form>
                ) : null}
              </Panel>
            </li>
          )
        })}
      </ul>
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Tu red</h2>
        {connected.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cuando conectes con alguien, queda en esta lista.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {connected.map((person) => (
              <li key={person.id} className="rounded-full border border-border px-3 py-1 text-sm">
                {person.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
