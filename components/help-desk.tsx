"use client"

import { useState } from "react"
import { FAQ, answerHelp } from "@/lib/help"

type Line = { from: "me" | "bot"; body: string }

export function HelpDesk() {
  const [open, setOpen] = useState<string | null>(FAQ[0].q)
  const [draft, setDraft] = useState("")
  const [lines, setLines] = useState<Line[]>([
    { from: "bot", body: "Pregúntame por los planes, Descubre, el chat o los pagos." },
  ])

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="grid gap-2">
        <h1 className="text-4xl">Ayuda</h1>
        <p className="text-sm text-muted-foreground">Respuestas del estudio. El chat de esta página no sale de Compás.</p>
        {FAQ.map((item) => (
          <article key={item.q} className="rounded-lg bg-card">
            <button type="button" className="w-full px-4 py-3 text-left font-bold" onClick={() => setOpen(open === item.q ? null : item.q)}>
              {item.q}
            </button>
            {open === item.q ? <p className="px-4 pb-4 text-sm text-muted-foreground">{item.a}</p> : null}
          </article>
        ))}
      </section>
      <section className="grid h-fit gap-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-xl">Chat de ayuda</h2>
        <ul className="grid max-h-80 gap-2 overflow-y-auto">
          {lines.map((line, index) => (
            <li key={`${line.from}-${index}`} className={line.from === "me" ? "justify-self-end rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground" : "justify-self-start rounded-2xl bg-[#242c32] px-3 py-2 text-sm"}>
              {line.body}
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const question = draft.trim()
            if (!question) return
            setLines((current) => [...current, { from: "me", body: question }, { from: "bot", body: answerHelp(question) }])
            setDraft("")
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="¿Cómo veo quién me dio like?"
            className="h-11 flex-1 rounded-md border border-border bg-[#12171b] px-3 text-sm outline-none"
          />
          <button type="submit" className="h-11 rounded-md bg-primary px-3 text-sm font-bold text-primary-foreground">
            Enviar
          </button>
        </form>
      </section>
    </div>
  )
}
