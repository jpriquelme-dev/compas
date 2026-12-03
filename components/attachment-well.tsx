"use client"

import { useState } from "react"
import { FileText, ImagePlus, X } from "lucide-react"

export type AttachmentItem = {
  id: string
  name: string
  preview: string | null
  onRemove: () => void
}

export function AttachmentWell({
  title,
  hint,
  accept,
  empty,
  error,
  onPick,
  items,
}: {
  title: string
  hint: string
  accept: string
  empty: string
  error: string
  onPick: (file: File) => void | Promise<void>
  items: AttachmentItem[]
}) {
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)

  async function take(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      await onPick(file)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
      <label
        className={
          over
            ? "grid cursor-pointer justify-items-center gap-2 rounded-2xl border border-dashed border-primary bg-[#242c32] px-4 py-6 text-center"
            : "grid cursor-pointer justify-items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-6 text-center hover:bg-[#1b2429]"
        }
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          void take(event.dataTransfer.files?.[0])
        }}
      >
        <ImagePlus className="size-6 text-[#c9d2d9]" strokeWidth={1.5} />
        <span className="text-sm font-bold">{busy ? "Guardando…" : "Suelta el archivo o elige uno"}</span>
        <span className="text-xs text-muted-foreground">{empty}</span>
        <input
          className="sr-only"
          type="file"
          accept={accept}
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            void take(file)
          }}
        />
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {items.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="relative overflow-hidden rounded-2xl border border-border bg-card">
              {item.preview ? (
                <img src={item.preview} alt={item.name} className="h-40 w-full object-cover" />
              ) : (
                <div className="flex h-24 items-center gap-3 px-4">
                  <FileText className="size-5 shrink-0 text-[#c9d2d9]" strokeWidth={1.5} />
                  <span className="truncate text-sm">{item.name}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <p className="truncate text-sm">{item.name}</p>
                <button type="button" aria-label={`Quitar ${item.name}`} className="grid size-8 place-items-center rounded-full hover:bg-[#242c32]" onClick={item.onRemove}>
                  <X className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
