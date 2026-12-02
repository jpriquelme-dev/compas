"use client"

import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { isSigned } from "@/lib/docs"

const DOORS = [
  {
    href: "/documentos",
    eyebrow: "Documentos",
    title: "Splitsheet, acuerdo y comprobante",
    text: "Reparte la obra, deja el encargo por escrito y anota el pago. Cada parte firma con su nombre.",
  },
  {
    href: "/perfil",
    eyebrow: "Perfil",
    title: "Tu bio y tus temas",
    text: "Pega un enlace de Spotify y el tema suena aquí. La búsqueda del catálogo se activa con las credenciales de la app.",
  },
  {
    href: "/comunidad",
    eyebrow: "Comunidad",
    title: "Foros por género",
    text: "Reggaetón, trap, folclore. Comparte un preset, una librería o una pregunta de la sesión.",
  },
  {
    href: "/demos",
    eyebrow: "Demos",
    title: "Treinta segundos y decides",
    text: "Aparece un productor, sus obras y un boceto. Te interesa o pasas. Filtra por género.",
  },
]

export function Desk() {
  const { snapshot } = useStore()
  if (!snapshot.ready) return <Pending label="Abriendo el estudio…" />

  const signed = snapshot.documents.filter(isSigned).length
  const name = snapshot.profile.name.trim()

  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Para productores y artistas</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">La sesión queda por escrito.</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {name ? `${name}, arma` : "Arma"} el splitsheet, el acuerdo y el comprobante. Muestra tus temas. Escucha un
          demo de treinta segundos y di si te interesa.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/documentos/split" className={buttonVariants({ size: "lg", className: "h-11 px-4" })}>
            Nuevo splitsheet
          </Link>
          <Link href="/demos" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-4" })}>
            Escuchar demos
          </Link>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-sm text-muted-foreground">Documentos</p>
          <p className="mt-2 font-serif text-3xl">{snapshot.documents.length}</p>
          <p className="mt-1 text-sm text-muted-foreground">{signed} firmados</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Temas en tu perfil</p>
          <p className="mt-2 font-serif text-3xl">{snapshot.profile.tracks.length}</p>
        </Panel>
        <Panel>
          <p className="text-sm text-muted-foreground">Demos que te interesan</p>
          <p className="mt-2 font-serif text-3xl">{snapshot.likes.length}</p>
        </Panel>
      </div>
      {snapshot.loadError ? <p className="text-sm text-destructive">{snapshot.loadError}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {DOORS.map((door) => (
          <Link key={door.href} href={door.href} className="block">
            <Panel className="h-full transition-colors hover:bg-muted/40">
              <Eyebrow>{door.eyebrow}</Eyebrow>
              <h2 className="mt-2 font-serif text-2xl">{door.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{door.text}</p>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  )
}
