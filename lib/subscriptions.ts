import { sql } from "@/lib/db"

export async function savePlan(viewerSub: string, plan: "studio" | "vip", provider: string) {
  await sql(
    `insert into subscriptions (viewer_sub, plan, provider) values ($1, $2, $3)
     on conflict (viewer_sub) do update set plan = excluded.plan, provider = excluded.provider, updated_at = now()`,
    [viewerSub, plan, provider],
  )
}

export async function readPlan(viewerSub: string): Promise<"free" | "studio" | "vip"> {
  const rows = await sql<{ plan: string }>("select plan from subscriptions where viewer_sub = $1", [viewerSub])
  const plan = rows[0]?.plan
  return plan === "studio" || plan === "vip" ? plan : "free"
}
