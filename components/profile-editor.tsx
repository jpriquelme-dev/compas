"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AttachmentWell } from "@/components/attachment-well"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { Field } from "@/components/field"
import { useStore } from "@/components/use-store"
import { SpotifyTrack } from "@/components/spotify-track"
import { parseSpotify } from "@/lib/spotify"
import { PROS } from "@/lib/useful-links"
import { compressImage } from "@/lib/images"
import { DemoShelf } from "@/components/demo-shelf"
import { CraftPicker, PublicPreview, PublicSwitches } from "@/components/profile-public"
import { deleteCurrentAccount } from "@/lib/auth"
import { displayName, legacyRole } from "@/lib/identity"
import { addProfilePhoto, addTrack, removeProfilePhoto, removeTrack, saveProfile, setProfilePhoto } from "@/lib/store"
import type { Profile, TrackLink } from "@/lib/types"

type FoundTrack = { id: string; name: string; artists: string; image?: string; preview?: string }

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
  const [wipe, setWipe] = useState(false)
  const [otherPro, setOtherPro] = useState(() => Boolean(initial.pro) && !PROS.some((item) => item.name === initial.pro))

  function patch(partial: Partial<Profile>) {
    setSaved(false)
    setDraft((current) => ({ ...current, ...partial }))
  }

  function save(event?: { preventDefault: () => void }) {
    event?.preventDefault()
    const next: Profile = {
      ...draft,
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      alias: draft.alias.trim(),
      city: draft.city.trim(),
      bio: draft.bio.trim(),
      roles: draft.roles,
      role: legacyRole(draft.roles),
      onboarded: true,
      name: "",
      links: {
        instagram: draft.links.instagram.trim(),
        soundcloud: draft.links.soundcloud.trim(),
        web: draft.links.web.trim(),
      },
      ipi: draft.ipi.replace(/\D/g, "").slice(0, 11),
      pro: draft.pro.trim(),
    }
    next.name = displayName(next)
    saveProfile(next)
    setDraft(next)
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
    const blocked = addTrack(track)
    if (blocked) {
      setLinkError(blocked)
      return
    }
    setDraft((current) => ({
      ...current,
      tracks: [track, ...current.tracks.filter((item) => item.spotifyId !== ref.id)].slice(0, 3),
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
      image: item.image || "",
      preview: item.preview || "",
    }
    const blocked = addTrack(track)
    if (blocked) {
      setSearchNote(blocked)
      return
    }
    setDraft((current) => ({
      ...current,
      tracks: [track, ...current.tracks.filter((row) => row.spotifyId !== item.id)].slice(0, 3),
    }))
    setFound((current) => current.filter((row) => row.id !== item.id))
    setQuery("")
    setSearchNote("")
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
      <AttachmentWell
        title="Foto de perfil"
        hint="Se ve en tu ficha. Una imagen, recortada en el navegador."
        accept="image/*"
        empty="JPG, PNG o WebP."
        error={photoError}
        onPick={async (file) => {
          try {
            const photo = await compressImage(file)
            setProfilePhoto(photo)
            patch({ photo })
            setPhotoError("")
          } catch (error) {
            setPhotoError(error instanceof Error ? error.message : "No pude guardar la foto.")
          }
        }}
        items={
          draft.photo
            ? [
                {
                  id: "avatar",
                  name: "Foto de perfil",
                  preview: draft.photo,
                  onRemove: () => {
                    setProfilePhoto(null)
                    patch({ photo: null })
                  },
                },
              ]
            : []
        }
      />
      <form id="profile-form" onSubmit={save} className="grid max-w-3xl gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="first-name">
            <Input id="first-name" className="h-11" value={draft.firstName} onChange={(event) => patch({ firstName: event.target.value })} />
          </Field>
          <Field label="Apellido" htmlFor="last-name">
            <Input id="last-name" className="h-11" value={draft.lastName} onChange={(event) => patch({ lastName: event.target.value })} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Alias / nombre artístico" htmlFor="alias">
            <Input id="alias" className="h-11" value={draft.alias} onChange={(event) => patch({ alias: event.target.value })} />
          </Field>
          <Field label="Ciudad" htmlFor="city">
            <Input id="city" className="h-11" value={draft.city} onChange={(event) => patch({ city: event.target.value })} />
          </Field>
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Categoría</p>
          <CraftPicker roles={draft.roles} onChange={(roles) => patch({ roles })} />
        </div>
        <div className="grid gap-4 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="grid gap-2">
            <p className="text-sm font-medium">Qué se ve en tu perfil público</p>
            <PublicSwitches value={draft.publicProfile} onChange={(publicProfile) => patch({ publicProfile })} />
          </div>
          <PublicPreview profile={{ ...draft, name: displayName({ ...draft, name: "" }), role: legacyRole(draft.roles) }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="IPI" htmlFor="ipi" hint="El número de autor o editor. De 9 a 11 dígitos.">
            <Input
              id="ipi"
              className="h-11"
              inputMode="numeric"
              value={draft.ipi}
              placeholder="00123456789"
              onChange={(event) => patch({ ipi: event.target.value.replace(/\D/g, "").slice(0, 11) })}
            />
          </Field>
          <Field label="PRO" htmlFor="pro" hint="La sociedad que cobra tu ejecución.">
            <select
              id="pro"
              className="h-11 w-full rounded-md border border-border bg-[#12171b] px-3 text-sm"
              value={otherPro ? "Otra" : draft.pro}
              onChange={(event) => {
                const next = event.target.value
                if (next === "Otra") {
                  setOtherPro(true)
                  patch({ pro: PROS.some((item) => item.name === draft.pro) ? "" : draft.pro })
                  return
                }
                setOtherPro(false)
                patch({ pro: next })
              }}
            >
              <option value="">Sin sociedad</option>
              {PROS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
              <option value="Otra">Otra</option>
            </select>
          </Field>
        </div>
        {otherPro ? (
          <Field label="Nombre de la PRO" htmlFor="pro-otra">
            <Input id="pro-otra" className="h-11" value={draft.pro} onChange={(event) => patch({ pro: event.target.value.slice(0, 80) })} />
          </Field>
        ) : null}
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
      </form>

      <AttachmentWell
        title="Galería"
        hint="Hasta seis fotos. Se quedan en este navegador."
        accept="image/*"
        empty={draft.photos.length >= 6 ? "Ya llegaste a seis fotos." : "Suelta otra imagen para sumarla."}
        error={photoError}
        onPick={async (file) => {
          if (draft.photos.length >= 6) {
            setPhotoError("La galería guarda hasta seis fotos.")
            return
          }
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
        items={draft.photos.map((photo) => ({
          id: photo.id,
          name: photo.name,
          preview: photo.dataUrl,
          onRemove: () => {
            removeProfilePhoto(photo.id)
            setDraft((current) => ({ ...current, photos: current.photos.filter((item) => item.id !== photo.id) }))
          },
        }))}
      />
      <Panel className="grid gap-4">
        <h2 className="text-2xl">Destacadas</h2>
        <p className="text-sm text-muted-foreground">Hasta 3 temas de Spotify. La búsqueda muestra la carátula y un play de treinta segundos.</p>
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
          <ul className="grid gap-3">
            {found.map((item) => (
              <li key={item.id} className="grid gap-2 rounded-2xl border border-border p-3">
                <SpotifyTrack title={item.name} artist={item.artists} image={item.image} preview={item.preview} spotifyId={item.id} />
                <Button type="button" variant="outline" className="h-9 w-fit" onClick={() => take(item)}>
                  Destacar
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {draft.tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay destacadas. Busca un tema o pega su enlace.</p>
        ) : (
          <ul className="grid gap-4">
            {draft.tracks.map((track) => (
              <li key={track.id} className="grid gap-2">
                <SpotifyTrack title={track.title} artist={track.artist} image={track.image} preview={track.preview} spotifyId={track.spotifyId} kind={track.kind} />
                <button
                  type="button"
                  className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
                  onClick={() => {
                    removeTrack(track.id)
                    setDraft((current) => ({ ...current, tracks: current.tracks.filter((item) => item.id !== track.id) }))
                  }}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <DemoShelf />
      <div className="flex items-center gap-3">
        <Button type="button" className="h-11 px-4" onClick={() => save()}>
          Guardar perfil
        </Button>
        {saved ? <p className="text-sm text-muted-foreground">Guardado en este navegador.</p> : null}
      </div>
      {wipe ? (
        <button type="button" className="w-fit text-sm text-destructive underline-offset-4 hover:underline" onClick={() => deleteCurrentAccount()}>
          Sí, borrar la cuenta, los documentos y los demos de este navegador
        </button>
      ) : (
        <button type="button" className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => setWipe(true)}>
          Borrar esta cuenta de este navegador
        </button>
      )}
    </div>
  )
}
