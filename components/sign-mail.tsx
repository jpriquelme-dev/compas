"use client"

import { useState } from "react"
import { pushNotice } from "@/lib/notices"

export function SignMail({
  docId,
  title,
  body,
  signerName,
  signerEmail,
  role,
  ownerEmail,
}: {
  docId: string
  title: string
  body: string
  signerName: string
  signerEmail: string
  role: string
  ownerEmail: string
}) {
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  if (!signerEmail.trim()) return null

  async function send() {
    setPending(true)
    setNote("")
    try {
      const response = await fetch("/api/mail/sign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ docId, title, body, signerName, signerEmail, role, ownerEmail }),
      })
      const payload = (await response.json()) as { error?: string; notice?: { title: string; body: string; href: string } }
      if (!response.ok || !payload.notice) {
        setNote(payload.error || "No pude preparar el enlace.")
        return
      }
      pushNotice(payload.notice)
      setNote(payload.notice.body)
    } catch {
      setNote("No pude preparar el enlace.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid gap-1">
      <button type="button" className="w-fit text-sm font-bold text-primary" disabled={pending} onClick={() => void send()}>
        {pending ? "Enviando el enlace…" : `Enviar enlace de firma a ${signerEmail}`}
      </button>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
    </div>
  )
}
