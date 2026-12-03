export const FAQ = [
  {
    q: "¿Dónde queda mi cuenta?",
    a: "En este navegador. La contraseña nueva también se elige aquí. No es un correo de recuperación.",
    keys: ["cuenta", "contraseña", "navegador", "olvid"],
  },
  {
    q: "¿Cuántos documentos puedo crear?",
    a: "Free permite 2 documentos nuevos por día. Studio y VIP no tienen ese tope.",
    keys: ["documento", "splitsheet", "límite", "free", "día"],
  },
  {
    q: "¿Qué incluye cada plan?",
    a: "Free es $0, con documentos y likes diarios limitados. Studio cuesta $4.990 al mes: documentos y likes sin tope, ver quién te dio like, chat y reportes. VIP cuesta $9.990: todo lo de Studio y el color de acento.",
    keys: ["plan", "studio", "vip", "suscrip", "precio", "4990", "9990"],
  },
  {
    q: "¿Cómo pago?",
    a: "En Suscripción eliges Studio o VIP y Webpay o PayPal. El cobro sale cuando ese comercio está conectado. Probar el plan en este navegador no cobra.",
    keys: ["pago", "webpay", "paypal", "cobro", "tarjeta"],
  },
  {
    q: "¿Cómo funciona Descubre?",
    a: "Ves un perfil de muestra, escuchas el boceto y das like o lo pasas. Si esa persona también te dio like, el like es mutuo y, con Studio o VIP, se abre el chat.",
    keys: ["descubre", "like", "tinder", "match", "chat", "mensaje"],
  },
  {
    q: "¿Las personas de la red son reales?",
    a: "No. Los perfiles del directorio y sus likes de muestra son ficticios. Los mensajes quedan en este navegador.",
    keys: ["real", "fictic", "muestra", "demo", "perfil"],
  },
  {
    q: "¿Google y Spotify?",
    a: "Google entra si el despliegue tiene su cliente OAuth. Spotify busca en el catálogo si están las credenciales; si no, pegas el enlace del tema.",
    keys: ["google", "spotify", "oauth", "música"],
  },
  {
    q: "¿La firma del documento es legal?",
    a: "Es el nombre anotado en el papel. No es una firma electrónica certificada.",
    keys: ["firma", "legal", "electrón"],
  },
]

export function answerHelp(question: string): string {
  const text = question.trim().toLowerCase()
  if (text.length < 2) return "Escribe una pregunta sobre la cuenta, los planes, Descubre o los pagos."
  const hit = FAQ.find((item) => item.keys.some((key) => text.includes(key)) || text.includes(item.q.toLowerCase().slice(0, 12)))
  if (!hit) return "No tengo esa respuesta. Prueba con planes, documentos, likes, chat, Webpay o Spotify."
  return hit.a
}
