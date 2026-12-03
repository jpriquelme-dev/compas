import { ExternalLink } from "lucide-react"
import { Eyebrow, Panel } from "@/components/panel"
import { DISTRIBUTORS, MAJORS, PROS, type UsefulLink } from "@/lib/useful-links"

function Group({ title, text, items }: { title: string; text: string; items: UsefulLink[] }) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.href}>
            <a href={item.href} target="_blank" rel="noreferrer" className="block h-full">
              <Panel className="flex h-full flex-col gap-2 transition-colors hover:bg-[#242c32]">
                <span className="flex items-center justify-between gap-3 text-lg font-bold">
                  {item.name}
                  <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
                </span>
                <span className="text-sm text-muted-foreground">{item.note}</span>
              </Panel>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function UsefulLinks() {
  return (
    <div className="grid gap-8">
      <div className="max-w-2xl">
        <Eyebrow>Enlaces</Eyebrow>
        <h1 className="mt-3 text-4xl tracking-tight">Dónde llevar la obra.</h1>
        <p className="mt-3 text-muted-foreground">
          Distribuidoras, sellos y sociedades de gestión. Cada ficha abre el sitio oficial. El IPI y tu PRO se anotan en el perfil.
        </p>
      </div>
      <Group title="Independientes" text="Subes el master y llegas a las tiendas sin un sello." items={DISTRIBUTORS} />
      <Group title="Grandes" text="Sello, editorial y la distribuidora que trabaja con catálogos grandes." items={MAJORS} />
      <Group title="PRO" text="La sociedad que cobra la ejecución pública. En Chile es la SCD." items={PROS} />
    </div>
  )
}
