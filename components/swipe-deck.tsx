"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Panel, Pending } from "@/components/panel"
import { BeatPlayer } from "@/components/beat-player"
import { useStore } from "@/components/use-store"
import { PRODUCERS } from "@/lib/catalog"
import { GENEROS } from "@/lib/genres"
import { clearPasses, forgetDemo, markDemo } from "@/lib/store"
import type { Producer } from "@/lib/types"

export function SwipeDeck() {
  const { snapshot } = useStore()
  const [genre, setGenre] = useState<string>("Todos")
  const [dx, setDx] = useState(0)
  const [drag, setDrag] = useState<{ x: number } | null>(null)

  const deck = PRODUCERS.filter((producer) => {
    if (snapshot.likes.includes(producer.id) || snapshot.passes.includes(producer.id)) return false
    if (genre === "Todos") return true
    return producer.genres.includes(genre)
  })
  const current = deck[0]
  const liked = PRODUCERS.filter((producer) => snapshot.likes.includes(producer.id))

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return
      if (!current) return
      if (event.key === "ArrowLeft") markDemo(current.id, "pass")
      if (event.key === "ArrowRight") markDemo(current.id, "like")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [current])

  if (!snapshot.ready) return <Pending label="Armando el mazo…" />

  function vote(producer: Producer, kind: "like" | "pass") {
    setDx(0)
    setDrag(null)
    markDemo(producer.id, kind)
  }

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Demos</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Treinta segundos y decides.</h1>
        <p className="mt-3 text-muted-foreground">
          Aparece un productor, sus obras y un boceto. Te interesa o pasas. Las personas del mazo son de muestra.
        </p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por género">
        {["Todos", ...GENEROS].map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={genre === item}
            className={
              genre === item
                ? "h-10 shrink-0 rounded-full bg-primary px-3 text-sm text-primary-foreground"
                : "h-10 shrink-0 rounded-full border border-border px-3 text-sm text-muted-foreground"
            }
            onClick={() => setGenre(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {current ? (
        <article
          className="mx-auto grid w-full max-w-md gap-4 rounded-2xl p-5 text-white shadow-lg"
          style={{
            background: `linear-gradient(160deg, oklch(0.45 0.12 ${current.hue}), oklch(0.22 0.04 ${current.hue}))`,
            transform: `translateX(${dx}px) rotate(${dx / 28}deg)`,
            transition: drag ? "none" : "transform 160ms ease",
            touchAction: "pan-y",
          }}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button")) return
            setDrag({ x: event.clientX })
          }}
          onPointerMove={(event) => {
            if (!drag) return
            setDx(event.clientX - drag.x)
          }}
          onPointerUp={() => {
            if (!drag) return
            if (dx > 90) vote(current, "like")
            else if (dx < -90) vote(current, "pass")
            else setDx(0)
            setDrag(null)
          }}
          onPointerCancel={() => {
            setDrag(null)
            setDx(0)
          }}
        >
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-full bg-white/15 font-serif text-xl">
              {current.name.slice(0, 1)}
            </span>
            <div>
              <h2 className="font-serif text-3xl">{current.name}</h2>
              <p className="text-sm text-white/80">
                {current.role} · {current.city}
              </p>
            </div>
          </div>
          <p className="text-sm">{current.genres.join(" · ")}</p>
          <p className="text-sm text-white/85">{current.bio}</p>
          <BeatPlayer key={current.id} playerId={current.id} kit={current.kit} label={`Demo de ${current.name}`} />
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-white/70">Obras</p>
            <ul className="mt-1 text-sm">
              {current.works.map((work) => (
                <li key={work}>{work}</li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="h-12 rounded-xl bg-white/10 text-sm font-medium" onClick={() => vote(current, "pass")}>
              Paso
            </button>
            <button type="button" className="h-12 rounded-xl bg-white text-sm font-medium text-black" onClick={() => vote(current, "like")}>
              Me interesa
            </button>
          </div>
        </article>
      ) : (
        <Panel>
          <p>No quedan demos en {genre === "Todos" ? "el mazo" : genre}.</p>
          {snapshot.passes.length > 0 ? (
            <Button type="button" variant="outline" className="mt-4 h-11" onClick={() => clearPasses()}>
              Ver de nuevo los que pasaste
            </Button>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Prueba otro género.</p>
          )}
        </Panel>
      )}
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Te interesan</h2>
        {liked.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cuando marques me interesa, quedan en esta lista.</p>
        ) : (
          <ul className="grid gap-2">
            {liked.map((producer) => (
              <li key={producer.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-4 py-3">
                <span>
                  {producer.name}
                  <span className="text-muted-foreground"> · {producer.genres.join(", ")}</span>
                </span>
                <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => forgetDemo(producer.id)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
