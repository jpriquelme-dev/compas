import { randomBytes } from "node:crypto"
import { rememberCharge } from "@/lib/charges"
import { paypalFailure } from "@/lib/paypal"
import { planCharge, PLAN_PRICE } from "@/lib/plans"
import type { PlanId } from "@/lib/types"
import { requirePerson } from "@/lib/viewer"

const hits = new Map<string, { n: number; t: number }>()

function allow(ip: string): boolean {
  const now = Date.now()
  const row = hits.get(ip)
  if (!row || now - row.t > 60_000) {
    hits.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= 6) return false
  row.n += 1
  return true
}

function appUrl(): string | null {
  const value = process.env.COMPAS_APP_URL || ""
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" && url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return null
    return url.origin
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allow(ip)) return Response.json({ error: "Demasiados intentos. Espera un minuto." }, { status: 429 })

  let plan: PlanId = "free"
  let provider = ""
  let currency: "CLP" | "USD" = "CLP"
  try {
    const body = (await request.json()) as { plan?: PlanId; provider?: string; currency?: string }
    plan = body.plan === "vip" || body.plan === "studio" ? body.plan : "free"
    provider = body.provider || ""
    currency = body.currency === "USD" ? "USD" : "CLP"
  } catch {
    return Response.json({ error: "No pude leer el pedido." }, { status: 400 })
  }
  if (plan === "free" || (provider !== "webpay" && provider !== "paypal")) {
    return Response.json({ error: "Elige Studio o VIP, y Webpay o PayPal." }, { status: 400 })
  }
  const priced = planCharge(plan, provider === "paypal" ? currency : "CLP")
  const amount = provider === "webpay" ? PLAN_PRICE[plan] : priced.amount

  if (provider === "webpay") {
    const commerce = process.env.WEBPAY_COMMERCE_CODE
    const key = process.env.WEBPAY_API_KEY
    if (!commerce || !key) return Response.json({ error: "Webpay no está conectado en este despliegue." }, { status: 503 })
    const origin = appUrl()
    if (!origin) return Response.json({ error: "Falta la dirección pública de la app para volver del pago." }, { status: 503 })
    const host = process.env.WEBPAY_ENV === "production" ? "https://webpay3g.transbank.cl" : "https://webpay3gint.transbank.cl"
    const buy = `${plan === "vip" ? "v" : "s"}${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`
    try {
      const response = await fetch(`${host}/rswebpaytransaction/api/webpay/v1.2/transactions`, {
        method: "POST",
        headers: { "Tbk-Api-Key-Id": commerce, "Tbk-Api-Key-Secret": key, "Content-Type": "application/json" },
        body: JSON.stringify({
          buy_order: buy,
          session_id: buy,
          amount,
          return_url: `${origin}/suscripcion/retorno?provider=webpay`,
        }),
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      })
      if (!response.ok) return Response.json({ error: "Webpay no abrió el pago." }, { status: 502 })
      const body = (await response.json()) as { token?: string; url?: string }
      if (!body.token || !body.url) return Response.json({ error: "Webpay no devolvió el pago." }, { status: 502 })
      const redirect = new URL(body.url)
      if (redirect.hostname !== new URL(host).hostname) return Response.json({ error: "Webpay devolvió una dirección inesperada." }, { status: 502 })
      redirect.searchParams.set("token_ws", body.token)
      const proof = randomBytes(32).toString("base64url")
      rememberCharge(body.token, plan, amount, proof, undefined, "CLP", identity.sub)
      return Response.json({ url: redirect.toString(), proof })
    } catch {
      return Response.json({ error: "Webpay no respondió." }, { status: 502 })
    }
  }

  const id = process.env.PAYPAL_CLIENT_ID
  const secret = process.env.PAYPAL_CLIENT_SECRET
  if (!id || !secret) return Response.json({ error: "PayPal no está conectado en este despliegue." }, { status: 503 })
  const origin = appUrl()
  if (!origin) return Response.json({ error: "Falta la dirección pública de la app para volver del pago." }, { status: 503 })
  const live = "https://api-m.paypal.com"
  const sandbox = "https://api-m.sandbox.paypal.com"
  const preferred = process.env.PAYPAL_ENV === "live" ? live : sandbox
  const other = preferred === live ? sandbox : live
  try {
    const access = await paypalAccess(preferred, id, secret)
    const host = access ? preferred : other
    const token = access || (await paypalAccess(other, id, secret))
    if (!token) return Response.json({ error: "PayPal no aceptó las credenciales." }, { status: 502 })
    const orderResponse = await fetch(`${host}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{ amount: { currency_code: priced.currency, value: priced.paypalValue }, custom_id: plan, description: plan === "vip" ? "Compás VIP" : "Compás Studio" }],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: "Compás",
              shipping_preference: "NO_SHIPPING",
              user_action: "PAY_NOW",
              return_url: `${origin}/suscripcion/retorno?provider=paypal`,
              cancel_url: `${origin}/suscripcion`,
            },
          },
        },
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!orderResponse.ok) {
      const failure = (await orderResponse.json().catch(() => null)) as { details?: { issue?: string }[] } | null
      return Response.json({ error: paypalFailure(failure?.details?.[0]?.issue) }, { status: 502 })
    }
    const order = (await orderResponse.json()) as { id?: string; links?: { href?: string; rel?: string }[] }
    const approve = order.links?.find((link) => link.rel === "payer-action" || link.rel === "approve")?.href
    if (!order.id || !approve) return Response.json({ error: "PayPal no devolvió el pago." }, { status: 502 })
    const redirect = new URL(approve)
    if (!redirect.hostname.endsWith("paypal.com")) return Response.json({ error: "PayPal devolvió una dirección inesperada." }, { status: 502 })
    const proof = randomBytes(32).toString("base64url")
    rememberCharge(order.id, plan, priced.amount, proof, host, priced.currency, identity.sub)
    return Response.json({ url: redirect.toString(), proof })
  } catch {
    return Response.json({ error: "PayPal no respondió." }, { status: 502 })
  }
}

async function paypalAccess(host: string, id: string, secret: string): Promise<string | null> {
  const response = await fetch(`${host}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  })
  if (!response.ok) return null
  const body = (await response.json()) as { access_token?: string }
  return body.access_token || null
}
