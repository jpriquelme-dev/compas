import { Eyebrow, Panel } from "@/components/panel"

const NOW = [
  "Cuenta en este navegador, con contraseña fuerte, recuperación y Google cuando el despliegue lo tiene. Hay un perfil demo.",
  "Splitsheet, acuerdo y comprobante, con firma, PDF y envío.",
  "Conciliación de pagos recibidos contra los acuerdos.",
  "Directorio para conectar y dejar notas de trabajo.",
  "Foto de perfil, galería y adjuntos en el documento.",
  "Comunidad con posts que se abren, comentarios y adjuntos en este navegador.",
]

const NEXT = [
  {
    title: "La otra parte firma desde su teléfono",
    text: "Hoy la cuenta vive en un navegador. El paso siguiente es un servidor para que cada persona entre con la suya y firme el mismo documento.",
  },
  {
    title: "Cartola y cobro",
    text: "Importar un movimiento del banco, cruzarlo con el comprobante y mandar un link de pago.",
  },
  {
    title: "Boleta y factura",
    text: "Pasar del comprobante interno al documento tributario, con los datos del receptor.",
  },
  {
    title: "Calendario de sesión",
    text: "Reservar el estudio, la fecha de entrega y un recordatorio cuando el acuerdo se vence.",
  },
  {
    title: "Catálogo con ISRC",
    text: "Cada obra con código, autores, master y los stems de esa versión.",
  },
  {
    title: "Equipo del sello",
    text: "Roles: artista, productor, manager y sello, con permisos distintos sobre el mismo proyecto.",
  },
  {
    title: "Mensajes entre cuentas",
    text: "La nota de trabajo sale de este navegador y llega a la otra persona.",
  },
  {
    title: "Shows y equipo",
    text: "Fechas de gira, riders y el inventario de lo que hay en el estudio.",
  },
]

export function Roadmap() {
  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Hoja de ruta</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight">Hacia el escritorio completo del músico.</h1>
        <p className="mt-3 text-muted-foreground">
          Para una beta alcanza el estudio en este navegador: documentos, red, comunidad y el perfil. Lo que falta es que otra persona entre desde su teléfono al mismo documento, y que el cobro deje de ser una simulación.
        </p>
      </div>
      <Panel>
        <h2 className="font-serif text-2xl">Ya está en el estudio</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {NOW.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2">
        {NEXT.map((item) => (
          <Panel key={item.title}>
            <h2 className="font-serif text-2xl">{item.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
          </Panel>
        ))}
      </div>
    </div>
  )
}
