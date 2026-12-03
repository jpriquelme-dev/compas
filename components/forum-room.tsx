"use client"

import { use } from "react"
import Link from "next/link"
import { ForumFeed } from "@/components/forum-board"
import { Panel } from "@/components/panel"
import { generoFromSlug } from "@/lib/genres"

export function ForumRoom({ params }: { params: Promise<{ genero: string }> }) {
  const { genero } = use(params)
  const genre = generoFromSlug(genero)
  if (!genre) {
    return (
      <Panel>
        <p>Ese género no está en los foros.</p>
        <Link href="/comunidad" className="mt-3 inline-block text-sm text-primary">
          Volver a la comunidad
        </Link>
      </Panel>
    )
  }
  return <ForumFeed genre={genre} />
}
