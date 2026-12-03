"use client"

import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { isSigned } from "@/lib/docs"
import { paymentTotals } from "@/lib/payments"
import { formatCLP } from "@/lib/format"

const DOORS = [
  {
    href: "/descubre",
    eyebrow: "Descubre",
    title: "Escucha y decide",
    text: "Un perfil, sus temas destacados, y like o paso.",
  },
  {
    href: "/documentos",
    eyebrow: "Documentos",
    title: "Splitsheet, acuerdo y comprobante",
    text: "Reparte la obra, deja el encargo por escrito y anota el pago. Cada parte firma con su nombre.",
  },
  {
    href: "/pagos",
    eyebrow: "Pagos",
    title: "Concilia lo que entró",
    text: "Ves los comprobantes, los marcas cuando ya están en tu cuenta y los atas al acuerdo.",
  },
  {
    href: "/red",
    eyebrow: "Red",
    title: "Colaboradores de la sesión",
    text: "Escuchas un boceto, conectas y dejas una nota de trabajo. Filtra por género.",
  },
  {
    href: "/comunidad",
    eyebrow: "Comunidad",
    title: "El foro de la sesión",
    text: "Presets, librerías y charla por género. Puedes dejar un enlace o un archivo.",
  },
  {
    href: "/enlaces",
    eyebrow: "Enlaces",
    title: "Distribuidoras y sociedades",
    text: "DistroKid, ONErpm, Vydia, los grandes y tu PRO.",
  },
  {
    href: "/perfil",
    eyebrow: "Perfil",
    title: "Tu cara, tu bio y tus temas",
    text: "Foto, galería y un enlace de Spotify que suena aquí.",
  },
]

export function Desk() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo el estudio…" />

  const signed = snapshot.documents.filter(isSigned).length
  const name = snapshot.profile.name.trim()
  const payments = paymentTotals(snapshot.documents)

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Para productores y artistas</Eyebrow>
        <h1 className="mt-3 text-4xl tracking-tight sm:text-5xl">La sesión queda por escrito.</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {name ? `${name}, arma` : "Arma"} el splitsheet, el acuerdo y el comprobante. Muestra tus temas. Escucha un
          demo de treinta segundos y di si te interesa.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/documentos/split" className={buttonVariants({ size: "lg", className: "h-11 px-4" })}>
            Nuevo splitsheet
          </Link>
          <Link href="/descubre" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-4" })}>
            Descubre
          </Link>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted-foreground">Documentos</p>
          <p className="mt-2 text-3xl font-bold">{snapshot.documents.length}</p>
          <p className="mt-1 text-sm text-muted-foreground">{signed} firmados</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Temas en tu perfil</p>
          <p className="mt-2 text-3xl font-bold">{snapshot.profile.tracks.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Por conciliar</p>
          <p className="mt-2 text-3xl font-bold">{formatCLP(payments.pending)}</p>
        </Panel>
      </div>
      {snapshot.loadError ? <p className="text-sm text-destructive">{snapshot.loadError}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {DOORS.map((door) => (
          <Link key={door.href} href={door.href} className="block">
            <Panel className="h-full transition-colors hover:bg-[#242c32]">
              <Eyebrow>{door.eyebrow}</Eyebrow>
              <h2 className="mt-2 text-2xl">{door.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{door.text}</p>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  )
}
