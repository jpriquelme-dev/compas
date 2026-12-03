"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowBigDown, ArrowBigUp, MessageSquare, Paperclip } from "lucide-react"
import { PostComposer } from "@/components/post-composer"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { formatWhen } from "@/lib/format"
import { GENEROS, slugGenero } from "@/lib/genres"
import { commentsFor, deletePost, visiblePosts } from "@/lib/store"
import type { Post, PostKind } from "@/lib/types"
import { cn } from "@/lib/utils"

const KINDS: Record<PostKind, string> = { charla: "Charla", preset: "Preset", libreria: "Librería" }
const VOTES_KEY = "compas.post-votes.v1"

const EMPTY_VOTES: Record<string, number> = {}
const voteListeners = new Set<() => void>()
let voteRaw = ""
let voteCache: Record<string, number> = EMPTY_VOTES

function readVotes(): Record<string, number> {
  const raw = localStorage.getItem(VOTES_KEY) || "{}"
  if (raw === voteRaw) return voteCache
  voteRaw = raw
  try {
    const parsed = JSON.parse(raw) as Record<string, number>
    voteCache = parsed && typeof parsed === "object" ? parsed : EMPTY_VOTES
  } catch {
    voteCache = EMPTY_VOTES
  }
  return voteCache
}

function subscribeVotes(listener: () => void) {
  voteListeners.add(listener)
  return () => voteListeners.delete(listener)
}

export function ForumFeed({ genre }: { genre?: string }) {
  const { snapshot } = useStore()
  const [composing, setComposing] = useState(false)
  const votes = useSyncExternalStore(subscribeVotes, readVotes, () => EMPTY_VOTES)

  if (!snapshot.ready) return <Pending label="Abriendo la comunidad…" />

  const posts = visiblePosts(snapshot.posts).filter((post) => !genre || post.genre === genre)

  function vote(id: string, next: 1 | -1) {
    const current = readVotes()
    const value = current[id] === next ? 0 : next
    localStorage.setItem(VOTES_KEY, JSON.stringify({ ...current, [id]: value }))
    for (const listener of voteListeners) listener()
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
        <Link href="/comunidad" className={cn("shrink-0 rounded-full px-3 py-2 text-sm font-bold", !genre ? "bg-[#242c32] text-white" : "text-[#c9d2d9]")}>
          Todo
        </Link>
        {GENEROS.map((item) => (
          <Link
            key={item}
            href={`/comunidad/${slugGenero(item)}`}
            className={cn("shrink-0 rounded-full px-3 py-2 text-sm font-bold", genre === item ? "bg-[#242c32] text-white" : "text-[#c9d2d9]")}
          >
            {item}
          </Link>
        ))}
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl">{genre || "Comunidad"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Presets, librerías y notas. Lo que escribes queda en este navegador.</p>
          </div>
          <button type="button" className="h-11 shrink-0 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground" onClick={() => setComposing(true)}>
            Nuevo post
          </button>
        </div>
        {posts.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">Nadie escribió todavía{genre ? ` en ${genre}` : ""}.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {posts.map((post) => (
              <PostRow
                key={post.id}
                post={post}
                comments={commentsFor(post.id, snapshot.comments).length}
                vote={votes[post.id] || 0}
                onVote={vote}
                onDelete={() => deletePost(post.id)}
              />
            ))}
          </ul>
        )}
      </div>
      {composing ? <PostComposer authorName={snapshot.profile.name || "Anónimo"} genre={genre} onClose={() => setComposing(false)} /> : null}
    </div>
  )
}

function PostRow({
  post,
  comments,
  vote,
  onVote,
  onDelete,
}: {
  post: Post
  comments: number
  vote: number
  onVote: (id: string, next: 1 | -1) => void
  onDelete: () => void
}) {
  const score = 1 + vote
  const href = `/comunidad/p/${post.id}`
  return (
    <li className="flex gap-3 px-3 py-4">
      <div className="flex flex-col items-center text-[#c9d2d9]">
        <button type="button" aria-label="Arriba" className={vote === 1 ? "text-primary" : ""} onClick={() => onVote(post.id, 1)}>
          <ArrowBigUp className="size-6" />
        </button>
        <span className="text-xs font-bold">{score}</span>
        <button type="button" aria-label="Abajo" className={vote === -1 ? "text-[#e07a9a]" : ""} onClick={() => onVote(post.id, -1)}>
          <ArrowBigDown className="size-6" />
        </button>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">
          <Link href={`/comunidad/${slugGenero(post.genre)}`} className="font-bold text-[#c9d2d9] hover:text-white">
            g/{post.genre}
          </Link>
          {" · "}
          {post.author} · {formatWhen(post.createdAt)} · {KINDS[post.kind]}
          {post.tool ? ` · ${post.tool}` : ""}
          {post.sample ? " · Muestra" : ""}
        </p>
        <h2 className="mt-1 text-lg">
          <Link href={href} className="hover:underline">
            {post.title}
          </Link>
        </h2>
        <p className="mt-1 line-clamp-2 text-sm text-[#d5dde3]">{post.body}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Link href={href} className="inline-flex items-center gap-1 font-bold text-[#c9d2d9] hover:text-white">
            <MessageSquare className="size-3.5" />
            {comments === 1 ? "1 comentario" : `${comments} comentarios`}
          </Link>
          {post.fileName || post.fileUrl ? (
            <Link href={href} className="inline-flex items-center gap-1 hover:text-white">
              <Paperclip className="size-3.5" />
              {post.fileName || "Adjunto"}
            </Link>
          ) : null}
          {!post.sample ? (
            <button type="button" className="underline-offset-4 hover:underline" onClick={onDelete}>
              Borrar
            </button>
          ) : null}
        </div>
      </div>
      {post.fileUrl.startsWith("data:image/") ? (
        <Link href={href} className="hidden shrink-0 sm:block">
          <img src={post.fileUrl} alt="" className="size-16 rounded-lg object-cover" />
        </Link>
      ) : null}
    </li>
  )
}
