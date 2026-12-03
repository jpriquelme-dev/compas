import { PRODUCERS, SEED_COMMENTS, SEED_POSTS } from "@/lib/catalog"
import { craftsFromRole, displayName, isCraft, legacyRole, publicFlags, splitPersonName } from "@/lib/identity"
import { isSpotifyId, safeCover, safePreview } from "@/lib/spotify"
import { ACCENTS, DEMO_BYTES, demoLimitMessage, documentLimitMessage, likeLimitMessage, planAllows } from "@/lib/plans"
import type { AcuerdoDoc, Attachment, ChatThread, DemoClip, Doc, PlanId, Post, PostComment, Profile, ReceiptDoc, SplitDoc, TrackLink, WorkNote } from "@/lib/types"
import { emptyProfile } from "@/lib/types"

const LEGACY_KEY = "compas.v1"
const MAX_DOCS = 80
const MAX_POSTS = 100
const MAX_COMMENTS = 400
const MAX_TRACKS = 3
const MAX_FILES = 6

export type Snapshot = {
  ready: boolean
  loadError: string | null
  profile: Profile
  documents: Doc[]
  posts: Post[]
  comments: PostComment[]
  likes: string[]
  passes: string[]
  connections: string[]
  notes: WorkNote[]
  plan: PlanId
  incoming: string[]
  inboxSeeded: boolean
  chats: ChatThread[]
  likeStamps: string[]
  accent: string
}

type Saved = {
  profile: Profile
  documents: Doc[]
  posts: Post[]
  comments: PostComment[]
  likes: string[]
  passes: string[]
  connections: string[]
  notes: WorkNote[]
  plan: PlanId
  incoming: string[]
  inboxSeeded: boolean
  chats: ChatThread[]
  likeStamps: string[]
  accent: string
}

let activeId: string | null = null

function storageKey(): string {
  return activeId ? `compas.workspace.${activeId}` : LEGACY_KEY
}

const emptyData = {
  profile: emptyProfile(),
  documents: [] as Doc[],
  posts: [] as Post[],
  comments: [] as PostComment[],
  likes: [] as string[],
  passes: [] as string[],
  connections: [] as string[],
  notes: [] as WorkNote[],
  plan: "free" as PlanId,
  incoming: [] as string[],
  inboxSeeded: true,
  chats: [] as ChatThread[],
  likeStamps: [] as string[],
  accent: "",
}

const serverSnapshot: Snapshot = {
  ready: false,
  loadError: null,
  ...emptyData,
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

function isAttachment(value: unknown): value is Attachment {
  if (!value || typeof value !== "object") return false
  const file = value as Attachment
  return isString(file.id) && isString(file.name) && isString(file.mime) && isString(file.dataUrl) && file.dataUrl.length < 300_000
}

function filesOf(value: unknown): Attachment[] {
  return Array.isArray(value) ? value.filter(isAttachment).slice(0, MAX_FILES) : []
}

function cleanDemos(value: unknown): DemoClip[] {
  if (!Array.isArray(value)) return []
  const demos: DemoClip[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") continue
    const demo = item as DemoClip
    if (!isString(demo.id) || !isString(demo.name) || !isString(demo.mime)) continue
    if (!demo.mime.startsWith("audio/") || typeof demo.bytes !== "number" || demo.bytes <= 0 || demo.bytes > DEMO_BYTES) continue
    demos.push({ id: demo.id, name: demo.name.slice(0, 120), mime: demo.mime.slice(0, 80), bytes: Math.round(demo.bytes) })
    if (demos.length === 80) break
  }
  return demos
}

function normalizeProfile(profile: Profile): Profile {
  const base = emptyProfile()
  const storedFirst = isString(profile.firstName) ? profile.firstName.trim().slice(0, 60) : ""
  const storedLast = isString(profile.lastName) ? profile.lastName.trim().slice(0, 60) : ""
  const legacy = !storedFirst && !storedLast ? splitPersonName(isString(profile.name) ? profile.name : "") : { firstName: storedFirst, lastName: storedLast }
  const picked = Array.isArray(profile.roles) ? profile.roles.filter(isCraft) : []
  const roles = (picked.length > 0 ? picked : craftsFromRole(profile.role)).slice(0, 9)
  const alias = isString(profile.alias) ? profile.alias.trim().slice(0, 80) : ""
  const next: Profile = {
    ...base,
    ...profile,
    firstName: legacy.firstName,
    lastName: legacy.lastName,
    alias,
    roles,
    role: legacyRole(roles),
    photo: isString(profile.photo) ? profile.photo : null,
    photos: filesOf(profile.photos),
    links: { ...base.links, ...profile.links },
    ipi: isString(profile.ipi) ? profile.ipi.replace(/\D/g, "").slice(0, 11) : "",
    pro: isString(profile.pro) ? profile.pro.trim().slice(0, 80) : "",
    tracks: cleanTracks(profile.tracks),
    demos: cleanDemos(profile.demos),
    publicProfile: publicFlags(profile.publicProfile, base.publicProfile),
    onboarded: profile.onboarded === true,
  }
  next.name = displayName(next).slice(0, 120)
  return next
}

function normalizeDoc(doc: Doc): Doc {
  const attachments = filesOf(doc.attachments)
  if (doc.kind === "comprobante") {
    return {
      ...doc,
      attachments,
      currency: isString(doc.currency) && doc.currency.length === 3 ? doc.currency : "CLP",
      status: doc.status === "conciliado" ? "conciliado" : "pendiente",
      acuerdoId: isString(doc.acuerdoId) ? doc.acuerdoId : null,
      payerAlias: isString(doc.payerAlias) ? doc.payerAlias.trim().slice(0, 80) : "",
      receiverAlias: isString(doc.receiverAlias) ? doc.receiverAlias.trim().slice(0, 80) : "",
    }
  }
  if (doc.kind === "split") {
    return {
      ...doc,
      attachments,
      aka: isString(doc.aka) ? doc.aka : "",
      sheetDate: isString(doc.sheetDate) ? doc.sheetDate : doc.createdAt.slice(0, 10),
      parties: doc.parties.map((party) => ({
        ...party,
        alias: isString(party.alias) ? party.alias.trim().slice(0, 80) : "",
        affiliation: isString(party.affiliation) ? party.affiliation : "",
        publisher: isString(party.publisher) ? party.publisher : "",
      })),
    }
  }
  return {
    ...doc,
    attachments,
    clientAlias: isString(doc.clientAlias) ? doc.clientAlias.trim().slice(0, 80) : "",
    workerAlias: isString(doc.workerAlias) ? doc.workerAlias.trim().slice(0, 80) : "",
  }
}

export function addDemo(demo: DemoClip): string | null {
  const next = current()
  if (next.profile.demos.some((item) => item.id === demo.id)) return "Ese demo ya está."
  const blocked = demoLimitMessage(next.plan, next.profile.demos.length)
  if (blocked) return blocked
  if (next.profile.demos.length >= 80) return "Este navegador guarda hasta 80 demos."
  if (!demo.mime.startsWith("audio/") || demo.bytes <= 0 || demo.bytes > DEMO_BYTES) return "Cada demo puede pesar hasta 5 MB."
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, demos: [demo, ...next.profile.demos].slice(0, 80) },
  })
  return null
}

export function removeDemo(id: string) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, demos: next.profile.demos.filter((demo) => demo.id !== id) },
  })
}

function isPost(value: unknown): value is Post {
  if (!value || typeof value !== "object") return false
  const post = value as Post
  return isString(post.id) && isString(post.genre) && isString(post.title) && isString(post.body) && post.sample === false
}

function normalizePost(post: Post): Post {
  return {
    ...post,
    link: isString(post.link) ? post.link : "",
    fileName: isString(post.fileName) ? post.fileName : "",
    fileUrl: isString(post.fileUrl) ? post.fileUrl : "",
  }
}

function isComment(value: unknown): value is PostComment {
  if (!value || typeof value !== "object") return false
  const comment = value as PostComment
  return isString(comment.id) && isString(comment.postId) && isString(comment.author) && isString(comment.body) && comment.sample === false
}

function onlyCatalog(ids: unknown): string[] {
  const known = new Set(PRODUCERS.map((person) => person.id))
  if (!Array.isArray(ids)) return []
  return ids.filter((id): id is string => isString(id) && known.has(id))
}

function asPlan(value: unknown): PlanId {
  return value === "studio" || value === "vip" ? value : "free"
}

function readChats(value: unknown): ChatThread[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((thread): thread is ChatThread => !!thread && isString(thread.personId) && Array.isArray(thread.messages))
    .slice(0, 40)
    .map((thread) => ({
      personId: thread.personId,
      messages: thread.messages
        .filter((message) => message && (message.from === "me" || message.from === "them") && isString(message.body) && isString(message.id))
        .slice(-40)
        .map((message) => ({
          id: message.id,
          from: message.from,
          body: message.body.slice(0, 500),
          createdAt: isString(message.createdAt) ? message.createdAt : new Date().toISOString(),
        })),
    }))
}

function readSaved(): Omit<Snapshot, "ready"> {
  if (!activeId) return { ...emptyData, profile: emptyProfile(), loadError: null }
  try {
    const raw = localStorage.getItem(storageKey())
    if (!raw) return { ...emptyData, profile: emptyProfile(), loadError: null }
    const parsed = JSON.parse(raw) as Partial<Saved>
    const seeded = parsed.inboxSeeded === true
    return {
      profile: isProfile(parsed.profile) ? normalizeProfile(parsed.profile) : emptyProfile(),
      documents: Array.isArray(parsed.documents)
        ? parsed.documents
            .filter(isDoc)
            .slice(0, MAX_DOCS)
            .map(normalizeDoc)
            .filter((doc) => !doc.sample && !doc.id.startsWith("ejemplo-"))
        : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts.filter(isPost).slice(0, MAX_POSTS).map(normalizePost) : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments.filter(isComment).slice(0, MAX_COMMENTS) : [],
      likes: onlyCatalog(parsed.likes),
      passes: onlyCatalog(parsed.passes),
      connections: onlyCatalog(parsed.connections),
      notes: Array.isArray(parsed.notes)
        ? parsed.notes.filter(
            (note): note is WorkNote =>
              !!note && isString(note.id) && isString(note.personId) && isString(note.body) && isString(note.createdAt) && onlyCatalog([note.personId]).length === 1,
          )
        : [],
      plan: asPlan(parsed.plan),
      incoming: onlyCatalog(seeded ? parsed.incoming : []),
      inboxSeeded: true,
      chats: readChats(parsed.chats).filter((thread) => onlyCatalog([thread.personId]).length === 1),
      likeStamps: Array.isArray(parsed.likeStamps) ? parsed.likeStamps.filter(isString).slice(-200) : [],
      accent: isString(parsed.accent) && ACCENTS.includes(parsed.accent as (typeof ACCENTS)[number]) ? parsed.accent : "",
      loadError: null,
    }
  } catch {
    return { ...emptyData, profile: emptyProfile(), loadError: "No pude leer lo guardado en este navegador." }
  }
}

function persist(next: Snapshot) {
  emit(next)
  if (!activeId) return
  try {
    const body: Saved = {
      profile: next.profile,
      documents: next.documents,
      posts: next.posts,
      comments: next.comments,
      likes: next.likes,
      passes: next.passes,
      connections: next.connections,
      notes: next.notes,
      plan: next.plan,
      incoming: next.incoming,
      inboxSeeded: next.inboxSeeded,
      chats: next.chats,
      likeStamps: next.likeStamps,
      accent: next.accent,
    }
    localStorage.setItem(storageKey(), JSON.stringify(body))
  } catch {
    emit({ ...next, loadError: "No se pudo guardar. El navegador no tiene espacio. Quita alguna foto." })
  }
}

export function bindAccount(id: string | null) {
  activeId = id
  if (typeof window === "undefined") return
  snapshot = { ...serverSnapshot, ...readSaved(), ready: true }
  emit(snapshot)
}

function current(): Snapshot {
  return snapshot.ready ? snapshot : { ...snapshot, ...readSaved(), ready: true }
}

if (typeof window !== "undefined") {
  snapshot = { ...serverSnapshot, ...emptyData, profile: emptyProfile(), ready: true }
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
  persist({ ...next, profile: normalizeProfile(profile), loadError: null })
}

function cleanTracks(value: unknown): TrackLink[] {
  if (!Array.isArray(value)) return []
  const tracks: TrackLink[] = []
  for (const item of value) {
    if (!item || typeof item !== "object") continue
    const track = item as TrackLink
    if (!isString(track.id) || !isString(track.title) || !isSpotifyId(track.spotifyId)) continue
    if (track.kind !== "track" && track.kind !== "album" && track.kind !== "artist" && track.kind !== "playlist") continue
    tracks.push({
      id: track.id,
      title: track.title.slice(0, 140),
      artist: isString(track.artist) ? track.artist.slice(0, 140) : "",
      kind: track.kind,
      spotifyId: track.spotifyId,
      image: safeCover(track.image),
      preview: safePreview(track.preview),
    })
    if (tracks.length === MAX_TRACKS) break
  }
  return tracks
}

export function addTrack(track: TrackLink): string | null {
  const next = current()
  if (next.profile.tracks.some((item) => item.spotifyId === track.spotifyId)) return "Ese tema ya está destacado."
  if (next.profile.tracks.length >= MAX_TRACKS) return "Puedes destacar 3 temas. Quita uno para sumar otro."
  const [clean] = cleanTracks([track])
  if (!clean) return "Ese tema de Spotify no sirve."
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, tracks: [clean, ...next.profile.tracks] },
  })
  return null
}

export function removeTrack(id: string) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, tracks: next.profile.tracks.filter((track) => track.id !== id) },
  })
}

export function upsertDoc(doc: Doc): string | null {
  const next = current()
  const exists = next.documents.some((item) => item.id === doc.id)
  if (!doc.sample && !exists) {
    const blocked = documentLimitMessage(next.plan, next.documents)
    if (blocked) return blocked
  }
  const documents = [doc, ...next.documents.filter((item) => item.id !== doc.id)].slice(0, MAX_DOCS)
  persist({ ...next, documents, loadError: null })
  return null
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
  persist({
    ...next,
    loadError: null,
    posts: next.posts.filter((post) => post.id !== id),
    comments: next.comments.filter((comment) => comment.postId !== id),
  })
}

export function addComment(comment: PostComment): string | null {
  const body = comment.body.trim()
  if (comment.author.trim().length < 2) return "Pon tu nombre en el perfil para comentar."
  if (body.length < 2) return "Escribe el comentario."
  const next = current()
  const clean: PostComment = {
    ...comment,
    author: comment.author.trim().slice(0, 80),
    body: body.slice(0, 500),
    sample: false,
  }
  persist({ ...next, loadError: null, comments: [...next.comments, clean].slice(-MAX_COMMENTS) })
  return null
}

export function commentsFor(postId: string, own: PostComment[]): PostComment[] {
  return [...SEED_COMMENTS.filter((comment) => comment.postId === postId), ...own.filter((comment) => comment.postId === postId)].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )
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

function withThread(chats: ChatThread[], personId: string): ChatThread[] {
  if (chats.some((thread) => thread.personId === personId)) return chats
  return [
    {
      personId,
      messages: [
        {
          id: `open-${personId}`,
          from: "them",
          body: "Like mutuo. El mensaje queda en este navegador.",
          createdAt: new Date().toISOString(),
        },
      ],
    },
    ...chats,
  ]
}

export function markDemo(id: string, vote: "like" | "pass"): string | null {
  const next = current()
  const already = next.likes.includes(id)
  if (vote === "like" && !already) {
    const blocked = likeLimitMessage(next.plan, next.likeStamps)
    if (blocked) return blocked
  }
  const likes = next.likes.filter((item) => item !== id)
  const passes = next.passes.filter((item) => item !== id)
  const mutual = vote === "like" && next.incoming.includes(id)
  persist({
    ...next,
    loadError: null,
    likes: vote === "like" ? [id, ...likes] : likes,
    passes: vote === "pass" ? [id, ...passes] : passes,
    likeStamps: vote === "like" && !already ? [new Date().toISOString(), ...next.likeStamps].slice(0, 200) : next.likeStamps,
    chats: mutual ? withThread(next.chats, id) : next.chats,
  })
  return null
}

export function setPlan(plan: PlanId) {
  const next = current()
  persist({ ...next, loadError: null, plan, accent: plan === "vip" ? next.accent : "" })
}

export function setAccent(accent: string): string | null {
  const next = current()
  if (!planAllows(next.plan, "custom")) return "El color de acento es de VIP."
  if (!ACCENTS.includes(accent as (typeof ACCENTS)[number])) return "Ese color no está en la paleta."
  persist({ ...next, loadError: null, accent })
  return null
}

export function sendMessage(personId: string, body: string): string | null {
  const next = current()
  const text = body.trim().slice(0, 500)
  if (text.length < 1) return "Escribe un mensaje."
  if (!planAllows(next.plan, "chat")) return "El chat se abre con Studio o VIP."
  if (!next.likes.includes(personId) || !next.incoming.includes(personId)) return "El chat espera un like mutuo."
  const chats = withThread(next.chats, personId).map((thread) =>
    thread.personId === personId
      ? {
          ...thread,
          messages: [...thread.messages, { id: crypto.randomUUID(), from: "me" as const, body: text, createdAt: new Date().toISOString() }].slice(-40),
        }
      : thread,
  )
  persist({ ...next, loadError: null, chats })
  return null
}

export function clearPasses() {
  const next = current()
  persist({ ...next, loadError: null, passes: [] })
}

export function setReceiptState(id: string, patch: Partial<Pick<ReceiptDoc, "status" | "acuerdoId">>) {
  const next = current()
  const doc = next.documents.find((item) => item.id === id)
  if (!doc || doc.kind !== "comprobante") return
  replaceDoc({ ...doc, ...patch })
}

export function addDocFile(docId: string, file: Attachment) {
  const next = current()
  const doc = next.documents.find((item) => item.id === docId)
  if (!doc || doc.attachments.length >= MAX_FILES) return
  replaceDoc({ ...doc, attachments: [file, ...doc.attachments] })
}

export function removeDocFile(docId: string, fileId: string) {
  const next = current()
  const doc = next.documents.find((item) => item.id === docId)
  if (!doc) return
  replaceDoc({ ...doc, attachments: doc.attachments.filter((file) => file.id !== fileId) })
}

export function setProfilePhoto(photo: string | null) {
  const next = current()
  persist({ ...next, loadError: null, profile: { ...next.profile, photo } })
}

export function addProfilePhoto(file: Attachment) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, photos: [file, ...next.profile.photos].slice(0, MAX_FILES) },
  })
}

export function removeProfilePhoto(id: string) {
  const next = current()
  persist({
    ...next,
    loadError: null,
    profile: { ...next.profile, photos: next.profile.photos.filter((file) => file.id !== id) },
  })
}

export function toggleConnection(id: string) {
  const next = current()
  const exists = next.connections.includes(id)
  persist({
    ...next,
    loadError: null,
    connections: exists ? next.connections.filter((item) => item !== id) : [id, ...next.connections],
  })
}

export function addNote(note: WorkNote) {
  const next = current()
  persist({ ...next, loadError: null, notes: [note, ...next.notes].slice(0, 100) })
}

export function visiblePosts(userPosts: Post[]): Post[] {
  return [...userPosts, ...SEED_POSTS].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
