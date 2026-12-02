"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow, Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { docKindLabel, docTitle, isSigned, sampleDocs, signatureCount } from "@/lib/docs"
import { formatWhen } from "@/lib/format"
import { upsertDoc } from "@/lib/store"

const ACTIONS = [
  { href: "/documentos/split", label: "Splitsheet" },
  { href: "/documentos/acuerdo", label: "Acuerdo" },
  { href: "/documentos/comprobante", label: "Comprobante" },
]

export function DocList() {
  const { snapshot } = useStore()
  const router = useRouter()
  if (!snapshot.ready) return <Pending label="Buscando documentos…" />

  function loadSamples() {
    const stamp = new Date().toISOString()
    for (const doc of sampleDocs(stamp)) {
      if (!snapshot.documents.some((item) => item.id === doc.id)) upsertDoc(doc)
    }
    router.push("/documentos/ejemplo-split")
  }

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <Eyebrow>Documentos</Eyebrow>
          <h1 className="mt-3 font-serif text-4xl tracking-tight">Lo que se acordó en la sesión.</h1>
          <p className="mt-3 text-muted-foreground">
            El reparto de la obra, el encargo por tarifa o porcentaje, y el comprobante del pago. La firma es el nombre
            escrito en el papel: sirve para imprimir, no es una firma certificada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ACTIONS.map((action) => (
            <Link key={action.href} href={action.href} className={buttonVariants({ size: "lg", className: "h-11 px-3.5" })}>
              {action.label}
            </Link>
          ))}
        </div>
      </div>
      {snapshot.documents.length === 0 ? (
        <Panel>
          <p className="font-medium">Todavía no hay documentos.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Empieza por un splitsheet o carga tres ejemplos para ver cómo quedan firmados.
          </p>
          <button type="button" className={buttonVariants({ variant: "outline", className: "mt-4 h-11" })} onClick={loadSamples}>
            Cargar tres ejemplos
          </button>
        </Panel>
      ) : (
        <ul className="grid gap-3">
          {snapshot.documents.map((doc) => {
            const count = signatureCount(doc)
            return (
              <li key={doc.id}>
                <Link href={`/documentos/${doc.id}`} className="block">
                  <Panel className="transition-colors hover:bg-muted/40">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Eyebrow>{docKindLabel(doc.kind)}</Eyebrow>
                        <h2 className="mt-1 font-serif text-2xl">{docTitle(doc)}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{formatWhen(doc.createdAt)}</p>
                      </div>
                      <p className="text-sm">
                        {isSigned(doc) ? "Firmado" : `${count.done} de ${count.total} firmas`}
                        {doc.sample ? " · Ejemplo" : ""}
                      </p>
                    </div>
                  </Panel>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
