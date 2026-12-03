import { readPlan } from "@/lib/subscriptions"
import { requirePerson } from "@/lib/viewer"

export async function GET(request: Request) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const plan = await readPlan(identity.sub)
  return Response.json({ plan }, { headers: { "cache-control": "private, no-store" } })
}
