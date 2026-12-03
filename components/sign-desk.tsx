"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatObra } from "@/lib/format"

type Sheet = {
  title: string
  body: string
  signerName: string
  role: string
  signedName: string | null
  signedAt: string | null
}

export function SignDesk({ token }: { token: string }) {
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [missing, setMissing] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let live = true
    void fetch(`/api/sign/${token}`)
      .then(async (response) => {
        if (!live) return
        if (!response.ok) {
          setMissing(true)
          return
        }
        const body = (await response.json()) as Sheet
        setSheet(body)
        setName(body.signerName || "")
      })
      .catch(() => {
        if (live) setMissing(true)
      })
    return () => {
      live = false
    }
  }, [token])

  async function sign(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError("")
    try {
      const response = await fetch(`/api/sign/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      })
      const body = (await response.json()) as { error?: string; signedName?: string }
      if (!response.ok) {
        setError(body.error || "No pude anotar la firma.")
        return
      }
      setSheet((current) => (current ? { ...current, signedName: body.signedName || name, signedAt: new Date().toISOString() } : current))
    } catch {
      setError("No pude anotar la firma.")
    } finally {
      setPending(false)
    }
  }

  if (missing) return <p>Este enlace de firma no está.</p>
  if (!sheet) return <p>Abriendo el documento…</p>

  return (
    <article className="paper rounded-xl px-5 py-8 text-[#241c14] sm:px-10">
      <p className="text-xs tracking-[0.18em] uppercase">Compás</p>
      <h1 className="mt-4 font-serif text-4xl">Firma</h1>
      <p className="mt-6 text-lg">{sheet.title}</p>
      <p className="mt-2 text-sm whitespace-pre-wrap">{sheet.body}</p>
      <div className="mt-8">
        <p className="text-xs tracking-wide uppercase">{sheet.role}</p>
        {sheet.signedName ? (
          <div>
            <p className="font-script text-4xl leading-none">{sheet.signedName}</p>
            {sheet.signedAt ? <p className="text-xs">{formatObra(sheet.signedAt)}</p> : null}
          </div>
        ) : (
          <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={(event) => void sign(event)}>
            <label className="grid gap-1.5 text-sm">
              Tu nombre
              <Input className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <Button type="submit" className="h-11" disabled={pending}>
              Anotar firma
            </Button>
          </form>
        )}
        {error ? <p className="mt-2 text-sm">{error}</p> : null}
      </div>
    </article>
  )
}
