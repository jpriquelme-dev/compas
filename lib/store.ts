import { SEED_POSTS } from "@/lib/catalog"
import type { AcuerdoDoc, Doc, Post, Profile, ReceiptDoc, SplitDoc, TrackLink } from "@/lib/types"
import { emptyProfile } from "@/lib/types"

const KEY = "compas.v1"
const MAX_DOCS = 80
const MAX_POSTS = 100
const MAX_TRACKS = 12

export type Snapshot = {
  ready: boolean
  loadError: string | null
  profile: Profile
  documents: Doc[]
  posts: Post[]
  likes: string[]
  passes: string[]
}

type Saved = {
  profile: Profile
  documents: Doc[]
  posts: Post[]
  likes: string[]
  passes: string[]
}

const serverSnapshot: Snapshot = {
  ready: false,
  loadError: null,
  profile: emptyProfile(),
  documents: [],
  posts: [],
  likes: [],
  passes: [],
}

let snapshot: Snapshot = serverSnapshot
const listeners = new Set<() => void>()

function emit(next: Snapshot) {
  snapshot = next
  for (const listener of listeners) listener()
}

function isString(value: unknown): value is string {
  return typeof value === "string"
}

function isProfile(value: unknown): value is Profile {
  if (!value || typeof value !== "object") return false
  const profile = value as Profile
  return (
    isString(profile.name) &&
    (profile.role === "productor" || profile.role === "artista" || profile.role === "ambos") &&
    isString(profile.city) &&
    isString(profile.bio) &&
    !!profile.links &&
    isString(profile.links.instagram) &&
    isString(profile.links.soundcloud) &&
    isString(profile.links.web) &&
    Array.isArray(profile.tracks)
  )
}

function isDoc(value: unknown): value is Doc {
  if (!value || typeof value !== "object") return false
  const doc = value as Doc
  return isString(doc.id) && (doc.kind === "split" || doc.kind === "acuerdo" || doc.kind === "comprobante")
}

function isPost(value: unknown): value is Post {
  if (!value || typeof value !== "object") return false
  const post = value as Post
  return isString(post.id) && isString(post.genre) && isString(post.title) && isString(post.body) && post.sample === false
}

function readSaved(): Pick<Snapshot, "profile" | "documents" | "posts" | "likes" | "passes" | "loadError"> {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      return { profile: emptyProfile(), documents: [], posts: [], likes: [], passes: [], loadError: null }
    }
    const parsed = JSON.parse(raw) as Partial<Saved>
    return {
      profile: isProfile(parsed.profile) ? parsed.profile : emptyProfile(),
      documents: Array.isArray(parsed.documents) ? parsed.documents.filter(isDoc).slice(0, MAX_DOCS) : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts.filter(isPost).slice(0, MAX_POSTS) : [],
      likes: Array.isArray(parsed.likes) ? parsed.likes.filter(isString) : [],
      passes: Array.isArray(parsed.passes) ? parsed.passes.filter(isString) : [],
      loadError: null,
    }
  } catch {
    return {
      profile: emptyProfile(),
      documents: [],
      posts: [],
      likes: [],
      passes: [],
      loadError: "No pude leer lo guardado en este navegador.",
    }
  }
}

function persist(next: Snapshot) {
  emit(next)
  try {
    const body: Saved = {
      profile: next.profile,
      documents: next.documents,
      posts: next.posts,
      likes: next.likes,
      passes: next.passes,
    }
    localStorage.setItem(KEY, JSON.stringify(body))
  } catch {
    emit({ ...next, loadError: "No se pudo guardar. El navegador no tiene espacio." })
  }
}

function current(): Snapshot {
  return snapshot.ready ? snapshot : { ...snapshot, ...readSaved(), ready: true }
}

if (typeof window !== "undefined") {
  snapshot = { ...serverSnapshot, ...readSaved(), ready: true }
}

export function getSnapshot(): Snapshot {
  return snapshot
}

export function getServerSnapshot(): Snapshot {
  return serverSnapshot
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function saveProfile(profile: Profile) {
  const next = current()
  persist({ ...next, profile: { ...profile, tracks: profile.tracks.slice(0, MAX_TRACKS) }, loadError: null })
}

export function addTrack(track: TrackLink) {
  const next = current()
  if (next.profile.tracks.some((item) => item.spotifyId === track.spotifyId)) return
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, tracks: [track, ...next.profile.tracks].slice(0, MAX_TRACKS) },
  })
}

export function removeTrack(id: string) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, tracks: next.profile.tracks.filter((track) => track.id !== id) },
  })
}

export function upsertDoc(doc: Doc) {
  const next = current()
  const documents = [doc, ...next.documents.filter((item) => item.id !== doc.id)].slice(0, MAX_DOCS)
  persist({ ...next, documents, loadError: null })
}

export function replaceDoc(doc: Doc) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    documents: next.documents.map((item) => (item.id === doc.id ? doc : item)),
  })
}

export function deleteDoc(id: string) {
  const next = current()
  persist({ ...next, loadError: null, documents: next.documents.filter((doc) => doc.id !== id) })
}

export function signSplitParty(docId: string, partyId: string, name: string, at: string) {
  const next = current()
  const doc = next.documents.find((item) => item.id === docId)
  if (!doc || doc.kind !== "split") return
  const updated: SplitDoc = {
    ...doc,
    parties: doc.parties.map((party) =>
      party.id === partyId ? { ...party, signedName: name.trim(), signedAt: at } : party,
    ),
  }
  replaceDoc(updated)
}

export function signAcuerdo(docId: string, side: "client" | "worker", name: string, at: string) {
  const next = current()
  const doc = next.documents.find((item) => item.id === docId)
  if (!doc || doc.kind !== "acuerdo") return
  const updated: AcuerdoDoc =
    side === "client"
      ? { ...doc, clientSignedName: name.trim(), clientSignedAt: at }
      : { ...doc, workerSignedName: name.trim(), workerSignedAt: at }
  replaceDoc(updated)
}

export function signReceipt(docId: string, name: string, at: string) {
  const next = current()
  const doc = next.documents.find((item) => item.id === docId)
  if (!doc || doc.kind !== "comprobante") return
  const updated: ReceiptDoc = { ...doc, signedName: name.trim(), signedAt: at }
  replaceDoc(updated)
}

export function addPost(post: Post) {
  const next = current()
  persist({ ...next, loadError: null, posts: [post, ...next.posts].slice(0, MAX_POSTS) })
}

export function deletePost(id: string) {
  const next = current()
  persist({ ...next, loadError: null, posts: next.posts.filter((post) => post.id !== id) })
}

export function forgetDemo(id: string) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    likes: next.likes.filter((item) => item !== id),
    passes: next.passes.filter((item) => item !== id),
  })
}

export function markDemo(id: string, vote: "like" | "pass") {
  const next = current()
  const likes = next.likes.filter((item) => item !== id)
  const passes = next.passes.filter((item) => item !== id)
  persist({
    ...next,
    loadError: null,
    likes: vote === "like" ? [id, ...likes] : likes,
    passes: vote === "pass" ? [id, ...passes] : passes,
  })
}

export function clearPasses() {
  const next = current()
  persist({ ...next, loadError: null, passes: [] })
}

export function visiblePosts(userPosts: Post[]): Post[] {
  return [...userPosts, ...SEED_POSTS].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
