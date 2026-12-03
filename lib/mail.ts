export function appOrigin(): string {
  const value = process.env.COMPAS_APP_URL || "https://compas.apps.grok.bot"
  try {
    const url = new URL(value)
    if (url.protocol === "https:" || url.hostname === "127.0.0.1" || url.hostname === "localhost") return url.origin
  } catch {
    return "https://compas.apps.grok.bot"
  }
  return "https://compas.apps.grok.bot"
}

export async function deliverMail(to: string, subject: string, text: string): Promise<"enviado" | "en espera"> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM || "Compás <onboarding@resend.dev>"
  if (!key) return "en espera"
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(8000),
    })
    return response.ok ? "enviado" : "en espera"
  } catch {
    return "en espera"
  }
}
