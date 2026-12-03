"use client"

import { useEffect, useRef, useState } from "react"
import { Panel } from "@/components/panel"
import { Button } from "@/components/ui/button"
import { useSession } from "@/components/use-session"
import { useStore } from "@/components/use-store"
import { deleteDemoFile, putDemoFile, readDemoFile } from "@/lib/demos"
import { DEMO_BYTES, demoSlotLimit } from "@/lib/plans"
import { addDemo, removeDemo } from "@/lib/store"
import type { DemoClip } from "@/lib/types"

function DemoRow({ accountId, demo }: { accountId: string; demo: DemoClip }) {
  const [url, setUrl] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  async function play() {
    setError("")
    const blob = await readDemoFile(accountId, demo.id)
    if (!blob) {
      setError("El audio no está en este navegador.")
      return
    }
    if (url) URL.revokeObjectURL(url)
    setUrl(URL.createObjectURL(blob))
  }

  return (
    <li className="grid gap-2 rounded-xl border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{demo.name}</p>
        <p className="text-xs text-muted-foreground">{(demo.bytes / (1024 * 1024)).toFixed(1)} MB</p>
      </div>
      {url ? <audio controls src={url} className="w-full" /> : null}
      <div className="flex gap-3">
        {url ? null : (
          <button type="button" className="text-sm font-bold text-primary" onClick={() => void play()}>
            Escuchar
          </button>
        )}
        <button
          type="button"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => {
            void deleteDemoFile(accountId, demo.id)
            removeDemo(demo.id)
          }}
        >
          Quitar
        </button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </li>
  )
}

export function DemoShelf() {
  const session = useSession()
  const { snapshot } = useStore()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [picked, setPicked] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)
  if (!snapshot.ready || !session.account) return null
  const accountId = session.account.id
  const limit = demoSlotLimit(snapshot.plan)
  const cap = Number.isFinite(limit) ? `${snapshot.profile.demos.length} de ${limit}` : `${snapshot.profile.demos.length}`
  const hint =
    snapshot.plan === "vip"
      ? "VIP sube demos de hasta 5 MB, sin tope de cantidad."
      : snapshot.plan === "studio"
        ? "Studio sube hasta 5 demos de 5 MB."
        : "Free sube 1 demo de hasta 5 MB."

  async function onFile(file: File | undefined) {
    if (!file) return
    setError("")
    if (!file.type.startsWith("audio/")) {
      setError("El demo tiene que ser un audio.")
      return
    }
    if (file.size > DEMO_BYTES) {
      setError("Cada demo puede pesar hasta 5 MB.")
      return
    }
    const demo: DemoClip = { id: crypto.randomUUID(), name: file.name.slice(0, 120), mime: file.type, bytes: file.size }
    const blocked = addDemo(demo)
    if (blocked) {
      setError(blocked)
      return
    }
    setPending(true)
    try {
      await putDemoFile(accountId, demo.id, file)
    } catch {
      removeDemo(demo.id)
      setError("No pude guardar el audio en este navegador.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Panel className="grid gap-4">
      <div>
        <h2 className="text-2xl">Demos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {hint} Llevas {cap}.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="sr-only"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            setPicked(file?.name ?? "")
            void onFile(file)
          }}
        />
        <Button type="button" variant="outline" className="h-11 px-4" disabled={pending} onClick={() => fileRef.current?.click()}>
          Elegir el archivo
        </Button>
        <p className="text-sm text-muted-foreground">{picked || "Ningún audio elegido."}</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {snapshot.profile.demos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay demos.</p>
      ) : (
        <ul className="grid gap-3">
          {snapshot.profile.demos.map((demo) => (
            <DemoRow key={demo.id} accountId={accountId} demo={demo} />
          ))}
        </ul>
      )}
      {pending ? <p className="text-sm text-muted-foreground">Guardando el audio…</p> : null}
    </Panel>
  )
}
