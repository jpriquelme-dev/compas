"use client"

import { useState } from "react"
import Link from "next/link"
import { Heart, MessageCircle, X } from "lucide-react"
import { BeatPlayer } from "@/components/beat-player"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { PRODUCERS } from "@/lib/catalog"
import { planAllows } from "@/lib/plans"
import { forgetDemo, markDemo, sendMessage } from "@/lib/store"

type Tab = "descubre" | "likes" | "chat"

export function DiscoverDeck() {
  const { snapshot } = useStore()
  const [tab, setTab] = useState<Tab>("descubre")
  const [notice, setNotice] = useState("")
  const [draft, setDraft] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)

  if (!snapshot.ready) return <Pending label="Abriendo Descubre…" />

  const seen = new Set([...snapshot.likes, ...snapshot.passes])
  const current = PRODUCERS.find((person) => !seen.has(person.id))
  const incoming = PRODUCERS.filter((person) => snapshot.incoming.includes(person.id))
  const matches = incoming.filter((person) => snapshot.likes.includes(person.id))
  const canSee = planAllows(snapshot.plan, "likes")
  const canChat = planAllows(snapshot.plan, "chat")
  const thread = snapshot.chats.find((item) => item.personId === openId)
  const person = PRODUCERS.find((item) => item.id === openId)

  function like(id: string) {
    const message = markDemo(id, "like")
    setNotice(message || "")
    if (!message && snapshot.incoming.includes(id)) setTab("chat")
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-4">
      <div className="grid grid-cols-3 rounded-lg bg-card p-1 text-sm font-bold">
        {(
          [
            ["descubre", "Descubre"],
            ["likes", "Likes"],
            ["chat", "Chat"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "h-10 rounded-md bg-[#242c32] text-white" : "h-10 rounded-md text-[#c9d2d9]"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "descubre" ? (
        current ? (
          <article className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <div
              className="grid h-40 place-items-center rounded-2xl text-5xl font-bold text-white"
              style={{ background: `oklch(0.42 0.08 ${current.hue})` }}
            >
              {current.name.slice(0, 1)}
            </div>
            <div>
              <p className="text-xs tracking-[0.14em] text-[#c9d2d9] uppercase">Perfil de muestra</p>
              <h1 className="text-3xl">{current.name}</h1>
              <p className="text-sm text-muted-foreground">
                {current.role} · {current.city}
              </p>
            </div>
            <p className="text-sm">{current.bio}</p>
            <p className="text-sm text-muted-foreground">{current.genres.join(" · ")}</p>
            <p className="text-sm">Obras: {current.works.join(", ")}</p>
            <BeatPlayer playerId={`discover-${current.id}`} kit={current.kit} label={`Boceto de ${current.name}`} />
            {notice ? <p className="text-sm text-destructive">{notice}</p> : null}
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                aria-label="Pasar"
                className="grid size-16 place-items-center rounded-full border border-[#e05b6a] text-[#e07a9a]"
                onClick={() => markDemo(current.id, "pass")}
              >
                <X className="size-7" />
              </button>
              <button
                type="button"
                aria-label="Like"
                className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground"
                onClick={() => like(current.id)}
              >
                <Heart className="size-7" />
              </button>
            </div>
          </article>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p>Ya viste los perfiles de muestra.</p>
            <button type="button" className="mt-3 text-sm text-primary" onClick={() => snapshot.passes.forEach((id) => forgetDemo(id))}>
              Volver a ver los que pasaste
            </button>
          </div>
        )
      ) : null}

      {tab === "likes" ? (
        canSee ? (
          <ul className="grid gap-2">
            {incoming.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-card px-4 py-3">
                <div>
                  <p className="font-bold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">Te dio like · perfil de muestra</p>
                </div>
                {snapshot.likes.includes(item.id) ? (
                  <button type="button" className="text-sm font-bold text-primary" onClick={() => { setOpenId(item.id); setTab("chat") }}>
                    Chat
                  </button>
                ) : (
                  <button type="button" className="text-sm font-bold" onClick={() => like(item.id)}>
                    Like
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="font-bold">Alguien te dio like.</p>
            <p className="mt-2 text-sm text-muted-foreground">Studio y VIP muestran el nombre y abren el chat. Free solo llega hasta el mazo.</p>
            <Link href="/suscripcion" className="mt-4 inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground">
              Ver planes
            </Link>
          </div>
        )
      ) : null}

      {tab === "chat" ? (
        !canChat ? (
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="font-bold">El chat es de Studio y VIP.</p>
            <Link href="/suscripcion" className="mt-4 inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground">
              Ver planes
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            <ul className="grid gap-2">
              {matches.length === 0 ? <li className="text-sm text-muted-foreground">Cuando el like sea mutuo, el chat aparece aquí.</li> : null}
              {matches.map((item) => (
                <li key={item.id}>
                  <button type="button" className="flex w-full items-center gap-3 rounded-lg bg-card px-4 py-3 text-left" onClick={() => setOpenId(item.id)}>
                    <MessageCircle className="size-4 text-primary" />
                    <span className="font-bold">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            {person && thread ? (
              <section className="grid gap-3 rounded-2xl border border-border bg-card p-4">
                <h2 className="text-xl">{person.name}</h2>
                <p className="text-xs text-muted-foreground">Perfil de muestra. Los mensajes quedan en este navegador.</p>
                <ul className="grid max-h-64 gap-2 overflow-y-auto">
                  {thread.messages.map((message) => (
                    <li key={message.id} className={message.from === "me" ? "justify-self-end rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground" : "justify-self-start rounded-2xl bg-[#242c32] px-3 py-2 text-sm"}>
                      {message.body}
                    </li>
                  ))}
                </ul>
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const message = sendMessage(person.id, draft)
                    setNotice(message || "")
                    if (!message) setDraft("")
                  }}
                >
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Escribe"
                    className="h-11 flex-1 rounded-md border border-border bg-[#12171b] px-3 text-sm outline-none"
                  />
                  <button type="submit" className="h-11 rounded-md bg-primary px-3 text-sm font-bold text-primary-foreground">
                    Enviar
                  </button>
                </form>
                {notice ? <p className="text-sm text-destructive">{notice}</p> : null}
              </section>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  )
}
