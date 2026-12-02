export type Role = "oficio" | "duda" | "otro"

export type Option = {
  id: string
  label: string
}

export type Brief = {
  title: string
  context: string
  stakes: string
  options: Option[]
  constraints: string
  goodLooksLike: string
  horizonDays: number
}

export type Memo = {
  role: Role
  name: string
  mandate: string
  stance: string
  body: string
  assumption: string
  question: string
  leansToward: string | null
  leanLabel: string
}

export type Council = {
  memos: Memo[]
  tension: string
  preMortem: string
  gaps: string[]
  briefHash: string
}

export type Signature = {
  optionId: string
  because: string
  confidence: number
  reviewOn: string
  signedAt: string
}

export type Verdict = "acerte" | "me-equivoque" | "no-importaba"

export type CouncilHelp = "si" | "en-parte" | "no"

export type Outcome = {
  recordedAt: string
  whatHappened: string
  verdict: Verdict
  noteToPastSelf: string
  councilHelp: CouncilHelp
}

export type Postponement = {
  at: string
  note: string
  reviewOn: string
}

export type Decision = Brief & {
  id: string
  createdAt: string
  council: Council | null
  signature: Signature | null
  outcome: Outcome | null
  postponements: Postponement[]
}

export type Status = "abierta" | "firmada" | "para-revisar" | "cerrada"
