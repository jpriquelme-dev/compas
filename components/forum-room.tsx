"use client"

import { use, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { Field } from "@/components/field"
import { useStore } from "@/components/use-store"
import { generoFromSlug } from "@/lib/genres"
import { formatWhen } from "@/lib/format"
import { addPost, deletePost, visiblePosts } from "@/lib/store"
import type { PostKind } from "@/lib/types"

const KINDS: { id: PostKind; label: string }[] = [
  { id: "charla", label: "Charla" },
  { id: "preset", label: "Preset" },
  { id: "libreria", label: "Librería" },
]

export function ForumRoom({ params }: { params: Promise<{ genero: string }> }) {
  const { genero } = use(params)
  const genre = generoFromSlug(genero)
  const { snapshot } = useStore()
  const [kind, setKind] = useState<PostKind>("preset")
  const [author, setAuthor] = useState("")
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [tool, setTool] = useState("")
  const [error, setError] = useState("")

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
  if (!snapshot.ready) return <Pending label="Abriendo el foro…" />

  const room = genre
  const posts = visiblePosts(snapshot.posts).filter((post) => post.genre === room)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const name = (author || snapshot.profile.name).trim()
    if (name.length < 2 || title.trim().length < 2 || body.trim().length < 10) {
      setError("Hace falta un nombre, un título y un mensaje de al menos una frase.")
      return
    }
    addPost({
      id: crypto.randomUUID(),
      genre: room,
      kind,
      author: name,
      title: title.trim(),
      body: body.trim(),
      tool: tool.trim(),
      createdAt: new Date().toISOString(),
      sample: false,
    })
    setTitle("")
    setBody("")
    setTool("")
    setError("")
  }

  return (
    <div className="grid gap-8">
      <div>
        <Link href="/comunidad" className="text-sm text-muted-foreground hover:text-foreground">
          Comunidad
        </Link>
        <Eyebrow>Foro</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">{room}</h1>
      </div>
      <form onSubmit={submit} className="grid max-w-3xl gap-4">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={kind === item.id ? "default" : "outline"}
              className="h-11"
              aria-pressed={kind === item.id}
              onClick={() => setKind(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tu nombre" htmlFor="author">
            <Input
              id="author"
              className="h-11"
              value={author}
              placeholder={snapshot.profile.name || "Cómo te conocen"}
              onChange={(event) => setAuthor(event.target.value)}
            />
          </Field>
          {kind !== "charla" ? (
            <Field label="Herramienta" htmlFor="tool">
              <Input
                id="tool"
                className="h-11"
                value={tool}
                placeholder="Vital, Serum, Ableton"
                onChange={(event) => setTool(event.target.value)}
              />
            </Field>
          ) : null}
        </div>
        <Field label="Título" htmlFor="title">
          <Input id="title" className="h-11" value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Mensaje" htmlFor="body">
          <Textarea id="body" value={body} onChange={(event) => setBody(event.target.value)} />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" className="h-11 w-fit px-4">
          Publicar
        </Button>
      </form>
      {posts.length === 0 ? (
        <Panel>
          <p>Nadie escribió todavía en {room}.</p>
        </Panel>
      ) : (
        <ul className="grid gap-3">
          {posts.map((post) => (
            <li key={post.id}>
              <Panel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Eyebrow>
                    {KINDS.find((item) => item.id === post.kind)?.label}
                    {post.tool ? ` · ${post.tool}` : ""}
                    {post.sample ? " · Muestra" : ""}
                  </Eyebrow>
                  {!post.sample ? (
                    <button
                      type="button"
                      className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                      onClick={() => deletePost(post.id)}
                    >
                      Borrar
                    </button>
                  ) : null}
                </div>
                <h2 className="mt-2 font-serif text-2xl">{post.title}</h2>
                <p className="mt-2 text-sm whitespace-pre-wrap">{post.body}</p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {post.author} · {formatWhen(post.createdAt)}
                </p>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
