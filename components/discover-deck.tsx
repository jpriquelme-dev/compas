"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Compass, Flame, Heart, MessageCircle, RotateCcw, Send, SlidersHorizontal, Star, UserRound, X } from "lucide-react"
import { BeatPlayer } from "@/components/beat-player"
import { SpotifyTrack } from "@/components/spotify-track"
import { Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { PRODUCERS } from "@/lib/catalog"
import { GENEROS } from "@/lib/genres"
import { planAllows } from "@/lib/plans"
import { forgetDemo, markDemo, sendMessage } from "@/lib/store"
import type { Producer } from "@/lib/types"
import { cn } from "@/lib/utils"

type Tab = "swipe" | "explorar" | "likes" | "chat" | "perfil"
type RoleFilter = "todos" | "Productor" | "Productora" | "Artista"

const CITIES = [...new Set(PRODUCERS.map((person) => person.city))]

export function DiscoverDeck() {
  const { snapshot } = useStore()
  const [tab, setTab] = useState<Tab>("swipe")
  const [notice, setNotice] = useState("")
  const [draft, setDraft] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [role, setRole] = useState<RoleFilter>("todos")
  const [city, setCity] = useState("")
  const [genre, setGenre] = useState("")
  const [history, setHistory] = useState<string[]>([])

  if (!snapshot.ready) return <Pending label="Abriendo Descubre…" />

  const seen = new Set([...snapshot.likes, ...snapshot.passes])
  const pool = PRODUCERS.filter((person) => {
    if (role !== "todos" && person.role !== role) return false
    if (city && person.city !== city) return false
    if (genre && !person.genres.includes(genre)) return false
    return true
  })
  const current = pool.find((person) => !seen.has(person.id))
  const incoming = PRODUCERS.filter((person) => snapshot.incoming.includes(person.id))
  const matches = incoming.filter((person) => snapshot.likes.includes(person.id))
  const canSee = planAllows(snapshot.plan, "likes")
  const canChat = planAllows(snapshot.plan, "chat")
  const thread = snapshot.chats.find((item) => item.personId === openId)
  const person = PRODUCERS.find((item) => item.id === openId)

  function like(id: string) {
    const message = markDemo(id, "like")
    setNotice(message || "")
    if (message) return false
    setHistory((items) => [id, ...items].slice(0, 20))
    if (snapshot.incoming.includes(id)) {
      setOpenId(id)
      setTab("chat")
    }
    return true
  }

  function pass(id: string) {
    markDemo(id, "pass")
    setHistory((items) => [id, ...items].slice(0, 20))
    setNotice("")
  }

  function rewind() {
    const id = history[0]
    if (!id) return
    forgetDemo(id)
    setHistory((items) => items.slice(1))
    setNotice("")
  }

  return (
    <div className="flex h-[calc(100svh-4rem)] flex-col">
      <div className="min-h-0 flex-1 px-3 pt-3">
        {tab === "swipe" ? (
          <SwipeCard
            person={current}
            notice={notice}
            canRewind={history.length > 0}
            onPass={pass}
            onLike={like}
            onRewind={rewind}
            catalogEmpty={PRODUCERS.length === 0}
            onFilters={() => setPrefsOpen(true)}
            onClear={() => {
              setRole("todos")
              setCity("")
              setGenre("")
            }}
            onReplay={() => snapshot.passes.forEach((id) => forgetDemo(id))}
          />
        ) : null}
        {tab === "explorar" ? (
          <div className="grid h-full content-start gap-3 overflow-y-auto">
            <h1 className="text-3xl">Explorar</h1>
            <div className="grid grid-cols-2 gap-3">
              {GENEROS.map((item) => {
                const count = PRODUCERS.filter((person) => person.genres.includes(item)).length
                return (
                  <button
                    key={item}
                    type="button"
                    className="rounded-2xl bg-card px-4 py-5 text-left"
                    onClick={() => {
                      setGenre(item)
                      setTab("swipe")
                    }}
                  >
                    <p className="text-lg font-bold">{item}</p>
                    <p className="text-xs text-muted-foreground">{count === 1 ? "1 perfil" : `${count} perfiles`}</p>
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}
        {tab === "likes" ? (
          canSee ? (
            <ul className="grid content-start gap-2 overflow-y-auto">
              {incoming.length === 0 ? <li className="text-sm text-muted-foreground">Nadie te ha dado like.</li> : null}
              {incoming.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3">
                  <div>
                    <p className="font-bold">{item.name}</p>
                    <p className="text-xs text-muted-foreground">Te dio like</p>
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
            <Locked title="Alguien te dio like." body="Studio y VIP muestran el nombre y abren el chat." />
          )
        ) : null}
        {tab === "chat" ? (
          !canChat ? (
            <Locked title="El chat es de Studio y VIP." body="El like mutuo abre la conversación en esos planes." />
          ) : (
            <div className="grid h-full content-start gap-3 overflow-y-auto">
              {matches.length === 0 ? <p className="text-sm text-muted-foreground">Cuando el like sea mutuo, el chat aparece aquí.</p> : null}
              {matches.map((item) => (
                <button key={item.id} type="button" className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3 text-left" onClick={() => setOpenId(item.id)}>
                  <MessageCircle className="size-4 text-primary" />
                  <span className="font-bold">{item.name}</span>
                </button>
              ))}
              {person && thread ? (
                <section className="grid gap-3 rounded-2xl bg-card p-4">
                  <h2 className="text-xl">{person.name}</h2>
                  <p className="text-xs text-muted-foreground">Los mensajes quedan en este navegador.</p>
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
                    <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Escribe" className="h-11 flex-1 rounded-md border border-border bg-[#12171b] px-3 text-sm outline-none" />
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
        {tab === "perfil" ? (
          <div className="grid content-start gap-3">
            <h1 className="text-3xl">{snapshot.profile.name || "Tu perfil"}</h1>
            <p className="text-sm text-muted-foreground">
              {snapshot.profile.city || "Sin ciudad"} · plan {snapshot.plan === "free" ? "Free" : snapshot.plan === "studio" ? "Studio" : "VIP"}
            </p>
            <p className="text-sm">{snapshot.profile.bio || "Todavía no escribes una bio."}</p>
            <Link href="/perfil" className="inline-flex h-11 w-fit items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
              Editar perfil
            </Link>
          </div>
        ) : null}
      </div>
      <nav className="no-print mx-3 mb-3 flex items-end justify-between rounded-full bg-[#1c2328] px-2 py-2" aria-label="Descubre">
        {(
          [
            ["swipe", "Swipe", Flame],
            ["explorar", "Explorar", Compass],
            ["likes", "Likes", Heart],
            ["chat", "Chat", MessageCircle],
            ["perfil", "Perfil", UserRound],
          ] as const
        ).map(([id, label, Icon]) => (
          <button key={id} type="button" className="grid min-w-14 justify-items-center gap-1 text-[11px]" onClick={() => setTab(id)}>
            <span className={cn("grid size-10 place-items-center rounded-full", tab === id ? "bg-white text-[#12171b]" : "text-[#c9d2d9]")}>
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
            {label}
          </button>
        ))}
      </nav>
      {prefsOpen ? (
        <Preferences
          role={role}
          city={city}
          genre={genre}
          onRole={setRole}
          onCity={setCity}
          onGenre={setGenre}
          onClose={() => setPrefsOpen(false)}
        />
      ) : null}
    </div>
  )
}

function SwipeCard({
  person,
  notice,
  canRewind,
  onPass,
  onLike,
  onRewind,
  catalogEmpty,
  onFilters,
  onClear,
  onReplay,
}: {
  person: Producer | undefined
  notice: string
  canRewind: boolean
  onPass: (id: string) => void
  onLike: (id: string) => void
  onRewind: () => void
  catalogEmpty: boolean
  onFilters: () => void
  onClear: () => void
  onReplay: () => void
}) {
  if (!person) {
    return (
      <div className="grid h-full place-items-center rounded-3xl bg-card px-6 text-center">
        <div>
          <p>{catalogEmpty ? "Todavía no hay perfiles." : "No hay más perfiles con estas preferencias."}</p>
          {catalogEmpty ? null : (
            <>
              <button type="button" className="mt-3 text-sm font-bold text-primary" onClick={onClear}>
                Quitar filtros
              </button>
              <button type="button" className="mt-2 block w-full text-sm text-muted-foreground" onClick={onReplay}>
                Volver a ver los que pasaste
              </button>
            </>
          )}
        </div>
      </div>
    )
  }
  return (
    <article className="relative h-full overflow-hidden rounded-3xl">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, oklch(0.55 0.12 ${person.hue}) 0%, oklch(0.28 0.06 ${person.hue}) 46%, #12171b 100%)`,
        }}
      />
      <button type="button" aria-label="Preferencias" className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-black/35 text-white" onClick={onFilters}>
        <SlidersHorizontal className="size-5" />
      </button>
      <p className="absolute top-6 left-1/2 -translate-x-1/2 text-sm font-bold">Para ti</p>
      <div className="absolute inset-x-0 bottom-24 px-4">
        <div className="mx-auto grid w-full max-w-md min-w-0">
        <div className="flex items-center gap-3">
          {person.photo ? <img src={person.photo} alt="" className="size-16 shrink-0 rounded-2xl object-cover" /> : null}
          <div className="min-w-0">
            <h1 className="truncate text-3xl">
              {person.name} <span className="text-xl font-medium">{person.role}</span>
            </h1>
            <p className="text-sm text-white/80">{person.city}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {person.genres.map((item) => (
            <span key={item} className="rounded-full bg-white/15 px-3 py-1 text-sm">
              {item}
            </span>
          ))}
        </div>
        <p className="mt-3 max-w-md text-sm">{person.bio}</p>
        {person.tracks && person.tracks.length > 0 ? (
          <ul className="mt-3 grid w-full min-w-0 max-w-md gap-2">
            {person.tracks.slice(0, 3).map((track) => (
              <li key={track.id} className="rounded-xl bg-black/45 p-2">
                <SpotifyTrack title={track.title} artist={track.artist} image={track.image} preview={track.preview} spotifyId={track.spotifyId} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 max-w-md">
            <BeatPlayer playerId={`discover-${person.id}`} kit={person.kit} label={`Boceto de ${person.name}`} />
          </div>
        )}
        {notice ? <p className="mt-2 text-sm text-[#ffd0d6]">{notice}</p> : null}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
        <Round label="Deshacer" disabled={!canRewind} onClick={onRewind}>
          <RotateCcw className="size-5" />
        </Round>
        <Round label="Pasar" tone="no" onClick={() => onPass(person.id)}>
          <X className="size-7" />
        </Round>
        <Round label="Destacar" tone="star" onClick={() => onLike(person.id)}>
          <Star className="size-5" />
        </Round>
        <Round label="Like" tone="yes" onClick={() => onLike(person.id)}>
          <Heart className="size-7" />
        </Round>
        <Round label="Enviar like" onClick={() => onLike(person.id)}>
          <Send className="size-5" />
        </Round>
      </div>
    </article>
  )
}

function Round({
  label,
  tone,
  disabled,
  onClick,
  children,
}: {
  label: string
  tone?: "no" | "yes" | "star"
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  const color = tone === "no" ? "text-[#e07a9a]" : tone === "yes" ? "text-[#5cb89c]" : tone === "star" ? "text-[#7eb6ff]" : "text-white"
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("grid place-items-center rounded-full bg-[#1c2328]/90 shadow-lg disabled:opacity-40", tone === "yes" || tone === "no" ? "size-16" : "size-12", color)}
    >
      {children}
    </button>
  )
}

function Preferences({
  role,
  city,
  genre,
  onRole,
  onCity,
  onGenre,
  onClose,
}: {
  role: RoleFilter
  city: string
  genre: string
  onRole: (value: RoleFilter) => void
  onCity: (value: string) => void
  onGenre: (value: string) => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#12171b] px-4 py-5">
      <div className="mx-auto grid w-full max-w-lg gap-6">
        <div className="flex items-center justify-center">
          <h2 className="text-xl">Preferencias</h2>
          <button type="button" aria-label="Listo" className="absolute right-4 grid size-11 place-items-center rounded-full bg-white text-[#12171b]" onClick={onClose}>
            <Check className="size-5" />
          </button>
        </div>
        <p className="text-sm">
          Busco{" "}
          <Chip value={role === "todos" ? "Todos" : role === "Productora" ? "Productoras" : role === "Productor" ? "Productores" : "Artistas"} />
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["todos", "Todos"],
              ["Productora", "Productoras"],
              ["Productor", "Productores"],
              ["Artista", "Artistas"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={cn("rounded-full px-3 py-2 text-sm", role === id ? "bg-white text-[#12171b]" : "bg-[#242c32]")} onClick={() => onRole(id)}>
              {label}
            </button>
          ))}
        </div>
        <div>
          <p className="text-sm font-bold">Ciudad</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={cn("rounded-full px-3 py-2 text-sm", city === "" ? "bg-white text-[#12171b]" : "bg-[#242c32]")} onClick={() => onCity("")}>
              Todas
            </button>
            {CITIES.map((item) => (
              <button key={item} type="button" className={cn("rounded-full px-3 py-2 text-sm", city === item ? "bg-white text-[#12171b]" : "bg-[#242c32]")} onClick={() => onCity(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-bold">Género</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={cn("rounded-full px-3 py-2 text-sm", genre === "" ? "bg-white text-[#12171b]" : "bg-[#242c32]")} onClick={() => onGenre("")}>
              Todos
            </button>
            {GENEROS.map((item) => (
              <button key={item} type="button" className={cn("rounded-full px-3 py-2 text-sm", genre === item ? "bg-white text-[#12171b]" : "bg-[#242c32]")} onClick={() => onGenre(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">Estos filtros ordenan los perfiles. No limitan quién puede darte like.</p>
      </div>
    </div>
  )
}

function Chip({ value }: { value: string }) {
  return <span className="rounded-full bg-[#242c32] px-3 py-1 font-bold">{value}</span>
}

function Locked({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-3xl bg-card p-6">
      <p className="font-bold">{title}</p>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
      <Link href="/suscripcion" className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
        Ver planes
      </Link>
    </div>
  )
}
