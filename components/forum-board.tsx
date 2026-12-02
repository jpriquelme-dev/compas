"use client"

import Link from "next/link"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { GENEROS, slugGenero } from "@/lib/genres"
import { visiblePosts } from "@/lib/store"

export function ForumBoard() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo la comunidad…" />
  const posts = visiblePosts(snapshot.posts)

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Comunidad</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">El foro por género.</h1>
        <p className="mt-3 text-muted-foreground">
          Presets, librerías y notas de sesión, ordenados por género. Lo marcado como muestra ya estaba aquí. Lo que
          escribas queda en este navegador.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {GENEROS.map((genre) => {
          const count = posts.filter((post) => post.genre === genre).length
          return (
            <li key={genre}>
              <Link href={`/comunidad/${slugGenero(genre)}`} className="block">
                <Panel className="transition-colors hover:bg-muted/40">
                  <h2 className="font-serif text-2xl">{genre}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {count === 0 ? "Sé el primero en escribir." : `${count} ${count === 1 ? "mensaje" : "mensajes"}`}
                  </p>
                </Panel>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
