export type Role = "productor" | "artista" | "ambos"

export const CRAFTS = [
  "Productor",
  "Artista",
  "Beatmaker",
  "Ingeniero de Grabación",
  "Ingeniero de Mezcla",
  "Ingeniero de Master",
  "Compositor",
  "Arreglista",
  "Instrumentista",
] as const

export type Craft = (typeof CRAFTS)[number]

export type PublicProfile = {
  legal: boolean
  alias: boolean
  photo: boolean
  city: boolean
  bio: boolean
  roles: boolean
  links: boolean
  ipi: boolean
  pro: boolean
  tracks: boolean
  demos: boolean
}

export type DemoClip = {
  id: string
  name: string
  mime: string
  bytes: number
}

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
  firstName: string
  lastName: string
  alias: string
  role: Role
  roles: Craft[]
  city: string
  bio: string
  photo: string | null
  photos: Attachment[]
  links: { instagram: string; soundcloud: string; web: string }
  ipi: string
  pro: string
  tracks: TrackLink[]
  demos: DemoClip[]
  publicProfile: PublicProfile
  onboarded: boolean
}

export type SplitParty = {
  id: string
  name: string
  alias: string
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
  clientAlias: string
  worker: string
  workerAlias: string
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
  payerAlias: string
  receiver: string
  receiverAlias: string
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

export function emptyPublicProfile(): PublicProfile {
  return {
    legal: false,
    alias: true,
    photo: true,
    city: true,
    bio: true,
    roles: true,
    links: true,
    ipi: false,
    pro: true,
    tracks: true,
    demos: true,
  }
}

export function emptyProfile(): Profile {
  return {
    name: "",
    firstName: "",
    lastName: "",
    alias: "",
    role: "productor",
    roles: [],
    city: "",
    bio: "",
    photo: null,
    photos: [],
    links: { instagram: "", soundcloud: "", web: "" },
    ipi: "",
    pro: "",
    tracks: [],
    demos: [],
    publicProfile: emptyPublicProfile(),
    onboarded: false,
  }
}
