"use client"

import { useEffect, useState } from "react"
import { AttachmentWell } from "@/components/attachment-well"
import { Field } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { GENEROS } from "@/lib/genres"
import { compressImage } from "@/lib/images"
import { addPost } from "@/lib/store"
import type { PostKind } from "@/lib/types"

const KINDS: { id: PostKind; label: string }[] = [
  { id: "charla", label: "Charla" },
  { id: "preset", label: "Preset" },
  { id: "libreria", label: "Librería" },
]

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

export function PostComposer({
  authorName,
  genre,
  onClose,
}: {
  authorName: string
  genre?: string
  onClose: () => void
}) {
  const [kind, setKind] = useState<PostKind>("charla")
  const [room, setRoom] = useState(genre && GENEROS.includes(genre as (typeof GENEROS)[number]) ? genre : GENEROS[0])
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [tool, setTool] = useState("")
  const [link, setLink] = useState("")
  const [fileName, setFileName] = useState("")
  const [fileUrl, setFileUrl] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const name = authorName.trim()
    if (name.length < 2 || title.trim().length < 2 || body.trim().length < 10) {
      setError("Hace falta un nombre en tu perfil, un título y un mensaje de al menos una frase.")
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
    onClose()
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-black/60 sm:place-items-center" role="presentation" onClick={onClose}>
      <form
        role="dialog"
        aria-labelledby="nuevo-post"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
        className="grid max-h-[92svh] w-full gap-4 overflow-y-auto rounded-t-3xl bg-[#191f24] p-5 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="nuevo-post" className="text-2xl">
            Nuevo post
          </h2>
          <button type="button" className="text-sm text-muted-foreground" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((item) => (
            <Button key={item.id} type="button" variant={kind === item.id ? "default" : "outline"} className="h-10" aria-pressed={kind === item.id} onClick={() => setKind(item.id)}>
              {item.label}
            </Button>
          ))}
        </div>
        <Field label="Género" htmlFor="post-genre">
          <select
            id="post-genre"
            className="h-11 w-full rounded-md border border-border bg-[#12171b] px-3 text-sm"
            value={room}
            onChange={(event) => setRoom(event.target.value)}
          >
            {GENEROS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        {kind !== "charla" ? (
          <Field label="Herramienta" htmlFor="post-tool">
            <Input id="post-tool" className="h-11" value={tool} placeholder="Vital, Serum, Ableton" onChange={(event) => setTool(event.target.value)} />
          </Field>
        ) : null}
        <Field label="Título" htmlFor="post-title">
          <Input id="post-title" className="h-11" value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Mensaje" htmlFor="post-body">
          <Textarea id="post-body" value={body} onChange={(event) => setBody(event.target.value)} />
        </Field>
        <Field label="Enlace" htmlFor="post-link" hint="http o https.">
          <Input id="post-link" className="h-11" value={link} placeholder="https://" onChange={(event) => setLink(event.target.value)} />
        </Field>
        <AttachmentWell
          title="Adjunto"
          hint="Una imagen, un preset chico o un enlace si el archivo pesa."
          accept="image/*,.fxp,.fst,.json,.txt,.zip"
          empty="Hasta unos 120 KB si no es imagen."
          error={error}
          onPick={async (file) => {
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
          items={
            fileName
              ? [
                  {
                    id: "draft",
                    name: fileName,
                    preview: fileUrl.startsWith("data:image/") ? fileUrl : null,
                    onRemove: () => {
                      setFileName("")
                      setFileUrl("")
                    },
                  },
                ]
              : []
          }
        />
        <Button type="submit" className="h-11">
          Publicar
        </Button>
      </form>
    </div>
  )
}
