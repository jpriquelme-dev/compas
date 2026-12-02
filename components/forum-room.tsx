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
import { compressImage } from "@/lib/images"
import { addPost, deletePost, visiblePosts } from "@/lib/store"
import type { PostKind } from "@/lib/types"

function safeLink(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return ""
  try {
    const url = new URL(trimmed)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    return url.toString()
  } catch {
    return null
  }
}

async function readForumFile(file: File): Promise<string> {
  if (file.type.startsWith("image/")) return compressImage(file)
  if (file.size > 120_000) throw new Error("Ese archivo es grande. Súbelo a un sitio y pega el enlace.")
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(new Error("No pude leer el archivo."))
    reader.readAsDataURL(file)
  })
  if (url.length > 280_000) throw new Error("Ese archivo es grande. Súbelo a un sitio y pega el enlace.")
  return url
}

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
  const [link, setLink] = useState("")
  const [fileName, setFileName] = useState("")
  const [fileUrl, setFileUrl] = useState("")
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
    const attached = safeLink(link)
    if (attached === null) {
      setError("El enlace tiene que empezar con http:// o https://.")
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
      link: attached,
      fileName,
      fileUrl,
      createdAt: new Date().toISOString(),
      sample: false,
    })
    setTitle("")
    setBody("")
    setTool("")
    setLink("")
    setFileName("")
    setFileUrl("")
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
        <Field label="Enlace" htmlFor="link" hint="Un preset, una carpeta o una referencia. http o https.">
          <Input id="link" className="h-11" value={link} placeholder="https://" onChange={(event) => setLink(event.target.value)} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-border px-3 text-sm">
            Adjuntar archivo
            <input
              className="sr-only"
              type="file"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                if (!file) return
                try {
                  const url = await readForumFile(file)
                  setFileName(file.name)
                  setFileUrl(url)
                  setError("")
                } catch (caught) {
                  setFileName("")
                  setFileUrl("")
                  setError(caught instanceof Error ? caught.message : "No pude adjuntar el archivo.")
                }
              }}
            />
          </label>
          {fileName ? <p className="text-sm text-muted-foreground">{fileName}</p> : null}
        </div>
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
                {post.link.startsWith("https://") || post.link.startsWith("http://") ? (
                  <a className="mt-3 inline-block text-sm text-primary underline-offset-4 hover:underline" href={post.link} target="_blank" rel="noreferrer">
                    {post.link}
                  </a>
                ) : null}
                {post.fileUrl ? (
                  <a className="mt-2 block text-sm text-primary underline-offset-4 hover:underline" href={post.fileUrl} download={post.fileName || "archivo"}>
                    {post.fileName || "Archivo"}
                  </a>
                ) : null}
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
