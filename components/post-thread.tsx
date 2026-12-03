"use client"

import { use, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowBigDown, ArrowBigUp } from "lucide-react"
import { Pending } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/components/use-store"
import { formatWhen } from "@/lib/format"
import { slugGenero } from "@/lib/genres"
import { addComment, commentsFor, visiblePosts } from "@/lib/store"
import type { Post } from "@/lib/types"

const KINDS = { charla: "Charla", preset: "Preset", libreria: "Librería" }
const VOTES_KEY = "compas.post-votes.v1"

const voteListeners = new Set<() => void>()

function readVote(id: string): number {
  try {
    const parsed = JSON.parse(localStorage.getItem(VOTES_KEY) || "{}") as Record<string, number>
    return parsed[id] || 0
  } catch {
    return 0
  }
}

function subscribeVotes(listener: () => void) {
  voteListeners.add(listener)
  return () => voteListeners.delete(listener)
}

function writeVote(id: string, value: number) {
  let current: Record<string, number> = {}
  try {
    current = JSON.parse(localStorage.getItem(VOTES_KEY) || "{}") as Record<string, number>
  } catch {
    current = {}
  }
  localStorage.setItem(VOTES_KEY, JSON.stringify({ ...current, [id]: value }))
  for (const listener of voteListeners) listener()
}

export function PostAttachment({ post }: { post: Post }) {
  const link = post.link.startsWith("https://") || post.link.startsWith("http://") ? post.link : ""
  return (
    <div className="grid gap-3">
      {link ? (
        <a className="text-sm text-primary underline-offset-4 hover:underline" href={link} target="_blank" rel="noreferrer">
          {link}
        </a>
      ) : null}
      {post.fileUrl.startsWith("data:image/") ? (
        <img src={post.fileUrl} alt={post.fileName || "Adjunto"} className="max-h-80 rounded-xl object-cover" />
      ) : null}
      {post.fileUrl && !post.fileUrl.startsWith("data:image/") ? (
        <a className="text-sm text-primary underline-offset-4 hover:underline" href={post.fileUrl} download={post.fileName || "archivo"}>
          Descargar {post.fileName || "archivo"}
        </a>
      ) : null}
    </div>
  )
}

export function PostThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { snapshot } = useStore()
  const [body, setBody] = useState("")
  const [error, setError] = useState("")
  const vote = useSyncExternalStore(subscribeVotes, () => readVote(id), () => 0)

  if (!snapshot.ready) return <Pending label="Abriendo el post…" />
  const post = visiblePosts(snapshot.posts).find((item) => item.id === id)
  if (!post) {
    return (
      <div>
        <p>Ese post no está.</p>
        <Link href="/comunidad" className="mt-3 inline-block text-sm text-primary">
          Volver a la comunidad
        </Link>
      </div>
    )
  }

  const thread = post
  const notes = commentsFor(thread.id, snapshot.comments)
  const score = 1 + vote

  function cast(next: 1 | -1) {
    writeVote(thread.id, vote === next ? 0 : next)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const message = addComment({
      id: crypto.randomUUID(),
      postId: thread.id,
      author: snapshot.profile.name || "Anónimo",
      body,
      createdAt: new Date().toISOString(),
      sample: false,
    })
    if (message) {
      setError(message)
      return
    }
    setBody("")
    setError("")
  }

  return (
    <article className="mx-auto grid max-w-2xl gap-6">
      <Link href={`/comunidad/${slugGenero(post.genre)}`} className="text-sm text-muted-foreground hover:text-white">
        g/{post.genre}
      </Link>
      <header className="flex gap-3">
        <div className="flex flex-col items-center text-[#c9d2d9]">
          <button type="button" aria-label="Arriba" className={vote === 1 ? "text-primary" : ""} onClick={() => cast(1)}>
            <ArrowBigUp className="size-6" />
          </button>
          <span className="text-xs font-bold">{score}</span>
          <button type="button" aria-label="Abajo" className={vote === -1 ? "text-[#e07a9a]" : ""} onClick={() => cast(-1)}>
            <ArrowBigDown className="size-6" />
          </button>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {post.author} · {formatWhen(post.createdAt)} · {KINDS[post.kind]}
            {post.tool ? ` · ${post.tool}` : ""}
          </p>
          <h1 className="mt-1 text-3xl">{post.title}</h1>
        </div>
      </header>
      <p className="whitespace-pre-wrap text-[#d5dde3]">{post.body}</p>
      <PostAttachment post={post} />
      <section className="grid gap-4">
        <h2 className="text-xl">{notes.length === 1 ? "1 comentario" : `${notes.length} comentarios`}</h2>
        {notes.length === 0 ? <p className="text-sm text-muted-foreground">Sé la primera respuesta.</p> : null}
        <ul className="grid gap-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-2xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">
                {note.author} · {formatWhen(note.createdAt)}
                {note.sample ? " · Muestra" : ""}
              </p>
              <p className="mt-1 text-sm whitespace-pre-wrap">{note.body}</p>
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="grid gap-3">
          <label className="text-sm font-bold" htmlFor="comentario">
            Tu comentario
          </label>
          <Textarea id="comentario" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Qué probaste, o cómo lo cobras." />
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="h-11 w-fit">
            Comentar
          </Button>
        </form>
      </section>
    </article>
  )
}
