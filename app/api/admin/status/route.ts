import { getIdentity } from "../../../../cursor/identity"
import { isAppOwner } from "@/lib/owner"

const PRIVATE = { "cache-control": "private, no-store" }

export async function GET(request: Request) {
  const identity = await getIdentity(request)
  if (!identity.verified || !isAppOwner(identity)) {
    return Response.json({ error: "Solo el dueño." }, { status: 403, headers: PRIVATE })
  }
  return Response.json(
    {
      name: identity.name,
      spotify: Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET),
      google: Boolean(process.env.GOOGLE_CLIENT_ID),
      webpay: Boolean(process.env.WEBPAY_COMMERCE_CODE && process.env.WEBPAY_API_KEY),
      paypal: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
      paypalLive: process.env.PAYPAL_ENV === "live",
      appUrl: Boolean(process.env.COMPAS_APP_URL),
    },
    { headers: PRIVATE },
  )
}
