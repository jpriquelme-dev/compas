import { chargeCurrency, chargePaypalHost, chargeViewer, dropCharge, ownsCharge, peekCharge } from "@/lib/charges"
import { PLAN_PRICE, PLAN_USD } from "@/lib/plans"
import { savePlan } from "@/lib/subscriptions"
import { requirePerson } from "@/lib/viewer"

const hits = new Map<string, { n: number; t: number }>()

function allow(ip: string): boolean {
  const now = Date.now()
  const row = hits.get(ip)
  if (!row || now - row.t > 60_000) {
    hits.set(ip, { n: 1, t: now })
    return true
  }
  if (row.n >= 8) return false
  row.n += 1
  return true
}

export async function POST(request: Request) {
  const identity = await requirePerson(request)
  if (identity instanceof Response) return identity
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  if (!allow(ip)) return Response.json({ error: "Demasiados intentos. Espera un minuto." }, { status: 429 })

  let provider = ""
  let token = ""
  let proof = ""
  try {
    const body = (await request.json()) as { provider?: string; token?: string; proof?: string }
    provider = body.provider || ""
    token = body.token || ""
    proof = body.proof || ""
  } catch {
    return Response.json({ error: "No pude leer la confirmación." }, { status: 400 })
  }
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(token)) return Response.json({ error: "El pago no trae un token válido." }, { status: 400 })
  const charge = peekCharge(token)
  if (!charge) return Response.json({ error: "Ese pago no está pendiente en este servidor." }, { status: 404 })
  if (!/^[A-Za-z0-9_-]{43}$/.test(proof) || !ownsCharge(token, proof)) {
    return Response.json({ error: "Este pago pertenece a otra sesión." }, { status: 403 })
  }
  const viewer = chargeViewer(token)
  if (viewer && viewer !== identity.sub) {
    return Response.json({ error: "Este pago pertenece a otra sesión." }, { status: 403 })
  }

  if (provider === "webpay") {
    const commerce = process.env.WEBPAY_COMMERCE_CODE
    const key = process.env.WEBPAY_API_KEY
    if (!commerce || !key) return Response.json({ error: "Webpay no está conectado." }, { status: 503 })
    const host = process.env.WEBPAY_ENV === "production" ? "https://webpay3g.transbank.cl" : "https://webpay3gint.transbank.cl"
    try {
      const response = await fetch(`${host}/rswebpaytransaction/api/webpay/v1.2/transactions/${token}`, {
        method: "PUT",
        headers: { "Tbk-Api-Key-Id": commerce, "Tbk-Api-Key-Secret": key },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      })
      if (!response.ok) return Response.json({ error: "Webpay no confirmó el pago." }, { status: 502 })
      const body = (await response.json()) as { status?: string; amount?: number }
      if (body.status !== "AUTHORIZED" || body.amount !== charge.amount) {
        return Response.json({ error: "Webpay no autorizó ese monto." }, { status: 402 })
      }
      dropCharge(token)
      await savePlan(identity.sub, charge.plan, "webpay")
      return Response.json({ ok: true, plan: charge.plan })
    } catch {
      return Response.json({ error: "Webpay no respondió." }, { status: 502 })
    }
  }

  if (provider !== "paypal") return Response.json({ error: "No reconocí el medio de pago." }, { status: 400 })
  const id = process.env.PAYPAL_CLIENT_ID
  const secret = process.env.PAYPAL_CLIENT_SECRET
  if (!id || !secret) return Response.json({ error: "PayPal no está conectado." }, { status: 503 })
  const live = "https://api-m.paypal.com"
  const sandbox = "https://api-m.sandbox.paypal.com"
  const saved = chargePaypalHost(token)
  const preferred = saved || (process.env.PAYPAL_ENV === "live" ? live : sandbox)
  const other = preferred === live ? sandbox : live
  try {
    const first = await paypalAccess(preferred, id, secret)
    const host = first ? preferred : other
    const access = first || (await paypalAccess(other, id, secret))
    if (!access) return Response.json({ error: "PayPal no aceptó las credenciales." }, { status: 502 })
    const capture = await fetch(`${host}/v2/checkout/orders/${token}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!capture.ok) return Response.json({ error: "PayPal no capturó el pago." }, { status: 502 })
    const body = (await capture.json()) as {
      status?: string
      purchase_units?: { payments?: { captures?: { amount?: { value?: string } }[] }; custom_id?: string }[]
    }
    const paid = Number(body.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || 0)
    const custom = body.purchase_units?.[0]?.custom_id
    const currency = chargeCurrency(token)
    const expected = currency === "USD" ? PLAN_USD[charge.plan] : PLAN_PRICE[charge.plan]
    const paidOk = currency === "USD" ? Math.abs(paid - expected) < 0.001 : paid === expected
    if (body.status !== "COMPLETED" || !paidOk || custom !== charge.plan || paidOk && expected !== charge.amount) {
      return Response.json({ error: "PayPal no confirmó ese plan." }, { status: 402 })
    }
    dropCharge(token)
    await savePlan(identity.sub, charge.plan, "paypal")
    return Response.json({ ok: true, plan: charge.plan })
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
