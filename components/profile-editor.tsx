"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { Field } from "@/components/field"
import { useStore } from "@/components/use-store"
import { embedHeight, embedSrc, isSpotifyId, parseSpotify } from "@/lib/spotify"
import { compressImage } from "@/lib/images"
import { addProfilePhoto, addTrack, removeProfilePhoto, removeTrack, saveProfile, setProfilePhoto } from "@/lib/store"
import type { Profile, Role, TrackLink } from "@/lib/types"

const ROLES: { id: Role; label: string }[] = [
  { id: "productor", label: "Productor" },
  { id: "artista", label: "Artista" },
  { id: "ambos", label: "Los dos" },
]

type FoundTrack = { id: string; name: string; artists: string }

export function ProfileEditor() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo tu perfil…" />
  return <ProfileForm initial={snapshot.profile} />
}

function ProfileForm({ initial }: { initial: Profile }) {
  const [draft, setDraft] = useState<Profile>(initial)
  const [saved, setSaved] = useState(false)
  const [link, setLink] = useState("")
  const [linkError, setLinkError] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [query, setQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [searchNote, setSearchNote] = useState("")
  const [found, setFound] = useState<FoundTrack[]>([])

  function patch(partial: Partial<Profile>) {
    setSaved(false)
    setDraft((current) => ({ ...current, ...partial }))
  }

  function save(event: React.FormEvent) {
    event.preventDefault()
    saveProfile({
      ...draft,
      name: draft.name.trim(),
      city: draft.city.trim(),
      bio: draft.bio.trim(),
      links: {
        instagram: draft.links.instagram.trim(),
        soundcloud: draft.links.soundcloud.trim(),
        web: draft.links.web.trim(),
      },
    })
    setSaved(true)
  }

  function addLink(event: React.FormEvent) {
    event.preventDefault()
    const ref = parseSpotify(link)
    if (!ref) {
      setLinkError("Pega un enlace de un tema, un álbum, un artista o una playlist de Spotify.")
      return
    }
    const track: TrackLink = {
      id: crypto.randomUUID(),
      title: ref.kind === "track" ? "Tema de Spotify" : ref.kind,
      artist: "",
      kind: ref.kind,
      spotifyId: ref.id,
    }
    addTrack(track)
    setDraft((current) => ({
      ...current,
      tracks: [track, ...current.tracks.filter((item) => item.spotifyId !== ref.id)].slice(0, 12),
    }))
    setLink("")
    setLinkError("")
  }

  async function search(event: React.FormEvent) {
    event.preventDefault()
    setSearching(true)
    setSearchNote("")
    setFound([])
    try {
      const response = await fetch(`/api/spotify/search?q=${encodeURIComponent(query)}`)
      const body = (await response.json()) as { mode?: string; tracks?: FoundTrack[]; error?: string }
      if (!response.ok) {
        setSearchNote(body.error || "Spotify no respondió.")
        return
      }
      if (body.mode === "manual") {
        setSearchNote("Sin credenciales de Spotify, pega el enlace del tema. La búsqueda se activa cuando la app las tiene.")
        return
      }
      setFound(body.tracks ?? [])
      if ((body.tracks ?? []).length === 0) setSearchNote("No apareció ningún tema con ese nombre.")
    } catch {
      setSearchNote("No se pudo buscar.")
    } finally {
      setSearching(false)
    }
  }

  function take(item: FoundTrack) {
    const track: TrackLink = {
      id: crypto.randomUUID(),
      title: item.name,
      artist: item.artists,
      kind: "track",
      spotifyId: item.id,
    }
    addTrack(track)
    setDraft((current) => ({
      ...current,
      tracks: [track, ...current.tracks.filter((row) => row.spotifyId !== item.id)].slice(0, 12),
    }))
  }

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Perfil</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Quién eres en la sesión.</h1>
        <p className="mt-3 text-muted-foreground">
          La foto, la bio, los enlaces y las obras. Cada tema de Spotify se puede escuchar aquí.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {draft.photo ? (
          <img src={draft.photo} alt="" className="size-24 rounded-full object-cover" />
        ) : (
          <span className="grid size-24 place-items-center rounded-full bg-muted font-serif text-3xl">
            {(draft.name || "C").slice(0, 1).toUpperCase()}
          </span>
        )}
        <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-border px-3 text-sm">
          Subir foto de perfil
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              try {
                const photo = await compressImage(file)
                setProfilePhoto(photo)
                patch({ photo })
                setPhotoError("")
              } catch (error) {
                setPhotoError(error instanceof Error ? error.message : "No pude guardar la foto.")
              }
            }}
          />
        </label>
      </div>
      {photoError ? <p className="text-sm text-destructive">{photoError}</p> : null}
      <form onSubmit={save} className="grid max-w-3xl gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="name">
            <Input id="name" className="h-11" value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
          </Field>
          <Field label="Ciudad" htmlFor="city">
            <Input id="city" className="h-11" value={draft.city} onChange={(event) => patch({ city: event.target.value })} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((role) => (
            <Button
              key={role.id}
              type="button"
              variant={draft.role === role.id ? "default" : "outline"}
              className="h-11"
              aria-pressed={draft.role === role.id}
              onClick={() => patch({ role: role.id })}
            >
              {role.label}
            </Button>
          ))}
        </div>
        <Field label="Bio" htmlFor="bio">
          <Textarea id="bio" value={draft.bio} onChange={(event) => patch({ bio: event.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Instagram" htmlFor="instagram">
            <Input
              id="instagram"
              className="h-11"
              value={draft.links.instagram}
              onChange={(event) => patch({ links: { ...draft.links, instagram: event.target.value } })}
              placeholder="@estudio"
            />
          </Field>
          <Field label="SoundCloud" htmlFor="soundcloud">
            <Input
              id="soundcloud"
              className="h-11"
              value={draft.links.soundcloud}
              onChange={(event) => patch({ links: { ...draft.links, soundcloud: event.target.value } })}
            />
          </Field>
          <Field label="Web" htmlFor="web">
            <Input
              id="web"
              className="h-11"
              value={draft.links.web}
              onChange={(event) => patch({ links: { ...draft.links, web: event.target.value } })}
            />
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" className="h-11 px-4">
            Guardar perfil
          </Button>
          {saved ? <p className="text-sm text-muted-foreground">Guardado en este navegador.</p> : null}
        </div>
      </form>

      <Panel className="grid gap-4">
        <h2 className="font-serif text-2xl">Fotos</h2>
        <label className="inline-flex h-11 w-fit cursor-pointer items-center rounded-lg border border-border px-3 text-sm">
          Agregar foto
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              try {
                const dataUrl = await compressImage(file)
                const photo = { id: crypto.randomUUID(), name: file.name, mime: "image/jpeg", dataUrl }
                addProfilePhoto(photo)
                setDraft((current) => ({ ...current, photos: [photo, ...current.photos].slice(0, 6) }))
                setPhotoError("")
              } catch (error) {
                setPhotoError(error instanceof Error ? error.message : "No pude guardar la foto.")
              }
            }}
          />
        </label>
        {draft.photos.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay fotos.</p> : null}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {draft.photos.map((photo) => (
            <li key={photo.id} className="grid gap-2">
              <img src={photo.dataUrl} alt={photo.name} className="h-32 w-full rounded-lg object-cover" />
              <button
                type="button"
                className="text-left text-sm text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => {
                  removeProfilePhoto(photo.id)
                  setDraft((current) => ({ ...current, photos: current.photos.filter((item) => item.id !== photo.id) }))
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="grid gap-4">
        <h2 className="font-serif text-2xl">Obras</h2>
        <form onSubmit={addLink} className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Enlace de Spotify" htmlFor="spotify" hint={linkError || "Tema, álbum, artista o playlist."}>
            <Input
              id="spotify"
              className="h-11"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://open.spotify.com/track/…"
            />
          </Field>
          <Button type="submit" className="h-11">
            Agregar
          </Button>
        </form>
        <form onSubmit={search} className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Buscar en Spotify" htmlFor="query">
            <Input id="query" className="h-11" value={query} onChange={(event) => setQuery(event.target.value)} />
          </Field>
          <Button type="submit" variant="outline" className="h-11" disabled={searching || query.trim().length < 2}>
            {searching ? "Buscando…" : "Buscar"}
          </Button>
        </form>
        {searchNote ? <p className="text-sm text-muted-foreground">{searchNote}</p> : null}
        {found.length > 0 ? (
          <ul className="grid gap-2">
            {found.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {item.name}
                  {item.artists ? ` · ${item.artists}` : ""}
                </span>
                <Button type="button" variant="outline" className="h-9" onClick={() => take(item)}>
                  Agregar
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {draft.tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay obras. Pega el enlace de un tema para escucharlo aquí.</p>
        ) : (
          <ul className="grid gap-4">
            {draft.tracks.map((track) => (
              <li key={track.id} className="grid gap-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm">
                    {track.title}
                    {track.artist ? ` · ${track.artist}` : ""}
                  </p>
                  <button
                    type="button"
                    className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                    onClick={() => {
                      removeTrack(track.id)
                      setDraft((current) => ({ ...current, tracks: current.tracks.filter((item) => item.id !== track.id) }))
                    }}
                  >
                    Quitar
                  </button>
                </div>
                {isSpotifyId(track.spotifyId) && ["track", "album", "artist", "playlist"].includes(track.kind) ? (
                  <iframe
                    title={track.title}
                    src={embedSrc({ kind: track.kind, id: track.spotifyId })}
                    width="100%"
                    height={embedHeight(track.kind)}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="rounded-lg"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
