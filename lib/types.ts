export type Role = "productor" | "artista" | "ambos"

export type SpotifyKind = "track" | "album" | "artist" | "playlist"

export type TrackLink = {
  id: string
  title: string
  artist: string
  kind: SpotifyKind
  spotifyId: string
  image?: string
  preview?: string
}

export type Attachment = {
  id: string
  name: string
  mime: string
  dataUrl: string
}

export type Profile = {
  name: string
  role: Role
  city: string
  bio: string
  photo: string | null
  photos: Attachment[]
  links: { instagram: string; soundcloud: string; web: string }
  ipi: string
  pro: string
  tracks: TrackLink[]
}

export type SplitParty = {
  id: string
  name: string
  role: string
  email: string
  affiliation: string
  publisher: string
  percent: number
  signedName: string | null
  signedAt: string | null
}

export type SplitDoc = {
  id: string
  kind: "split"
  sample: boolean
  createdAt: string
  song: string
  aka: string
  sheetDate: string
  parties: SplitParty[]
  attachments: Attachment[]
}

export type PayMode = "fee" | "porcentaje" | "ambos"

export type AcuerdoDoc = {
  id: string
  kind: "acuerdo"
  sample: boolean
  createdAt: string
  title: string
  client: string
  worker: string
  mode: PayMode
  fee: number
  percent: number
  percentOf: string
  scope: string
  deliverables: string
  due: string
  clientSignedName: string | null
  clientSignedAt: string | null
  workerSignedName: string | null
  workerSignedAt: string | null
  attachments: Attachment[]
}

export type ReceiptDoc = {
  id: string
  kind: "comprobante"
  sample: boolean
  createdAt: string
  number: string
  payer: string
  receiver: string
  amount: number
  concept: string
  method: string
  currency: string
  date: string
  signedName: string | null
  signedAt: string | null
  status: "pendiente" | "conciliado"
  acuerdoId: string | null
  attachments: Attachment[]
}

export type Doc = SplitDoc | AcuerdoDoc | ReceiptDoc

export type PostKind = "charla" | "preset" | "libreria"

export type Post = {
  id: string
  genre: string
  kind: PostKind
  author: string
  title: string
  body: string
  tool: string
  link: string
  fileName: string
  fileUrl: string
  createdAt: string
  sample: boolean
}

export type PostComment = {
  id: string
  postId: string
  author: string
  body: string
  createdAt: string
  sample: boolean
}

export type KitName = "dembow" | "trap" | "house" | "pop" | "folk" | "rock" | "jazz"

export type PlanId = "free" | "studio" | "vip"

export type ChatMessage = {
  id: string
  from: "me" | "them"
  body: string
  createdAt: string
}

export type ChatThread = {
  personId: string
  messages: ChatMessage[]
}

export type WorkNote = {
  id: string
  personId: string
  body: string
  createdAt: string
}

export type Producer = {
  id: string
  name: string
  role: string
  city: string
  genres: string[]
  bio: string
  works: string[]
  kit: KitName
  hue: number
  photo?: string
  tracks?: TrackLink[]
}

export function emptyProfile(): Profile {
  return {
    name: "",
    role: "productor",
    city: "",
    bio: "",
    photo: null,
    photos: [],
    links: { instagram: "", soundcloud: "", web: "" },
    ipi: "",
    pro: "",
    tracks: [],
  }
}
