import { requireIdentity, type PersonIdentity } from "../cursor/identity"

const PRIVATE = { "cache-control": "private, no-store" }

export async function requirePerson(request: Request): Promise<PersonIdentity | Response> {
  const identity = await requireIdentity(request)
  if (identity instanceof Response) return identity
  if (identity.kind !== "person") {
    return Response.json({ error: "Necesitas entrar." }, { status: 401, headers: PRIVATE })
  }
  return identity
}
