"use client"

import { use, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel, Pending } from "@/components/panel"
import { useStore } from "@/components/use-store"
import { docKindLabel, isSigned, modeLabel } from "@/lib/docs"
import { formatCLP, formatDay, formatMoney, formatWhen } from "@/lib/format"
import { compressImage } from "@/lib/images"
import { addDocFile, deleteDoc, removeDocFile, signAcuerdo, signReceipt, signSplitParty } from "@/lib/store"
import { ShareBar } from "@/components/share-bar"

function Paper({ children }: { children: React.ReactNode }) {
  return (
    <article className="paper rounded-xl px-5 py-8 text-[#241c14] sm:px-10">
      <p className="text-xs tracking-[0.18em] uppercase">Compás</p>
      {children}
    </article>
  )
}

function Signed({ name, at }: { name: string; at: string }) {
  return (
    <div>
      <p className="font-script text-4xl leading-none">{name}</p>
      <p className="text-xs">{formatWhen(at)}</p>
    </div>
  )
}

function SignRow({
  label,
  suggest,
  done,
  onSign,
}: {
  label: string
  suggest: string
  done: { name: string; at: string } | null
  onSign: (name: string) => void
}) {
  const [name, setName] = useState(suggest)
  if (done) return null
  return (
    <form
      className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault()
        if (name.trim().length < 2) return
        onSign(name.trim())
      }}
    >
      <label className="grid gap-1.5 text-sm">
        {label}
        <Input className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <Button type="submit" className="h-11">
        Anotar firma
      </Button>
    </form>
  )
}

export function DocRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const { snapshot } = useStore()
  const [confirming, setConfirming] = useState(false)
  const [fileError, setFileError] = useState("")
  if (!snapshot.ready) return <Pending label="Abriendo el documento…" />
  const doc = snapshot.documents.find((item) => item.id === id)
  if (!doc) {
    return (
      <Panel>
        <p>Este documento no está en este navegador.</p>
        <Link href="/documentos" className="mt-3 inline-block text-sm text-primary">
          Volver a documentos
        </Link>
      </Panel>
    )
  }

  const stamp = new Date().toISOString()

  return (
    <div className="grid gap-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/documentos" className="text-sm text-muted-foreground hover:text-foreground">
          Documentos
        </Link>
        <div className="flex flex-wrap gap-2">
          <ShareBar doc={doc} />
          <Button type="button" variant="outline" className="h-11" onClick={() => window.print()}>
            Imprimir
          </Button>
          {confirming ? (
            <Button
              type="button"
              variant="destructive"
              className="h-11"
              onClick={() => {
                deleteDoc(doc.id)
                router.push("/documentos")
              }}
            >
              Sí, borrar
            </Button>
          ) : (
            <Button type="button" variant="ghost" className="h-11" onClick={() => setConfirming(true)}>
              Borrar
            </Button>
          )}
        </div>
      </div>

      {doc.kind === "split" ? (
        <Paper>
          <h1 className="mt-4 font-serif text-4xl">Splitsheet</h1>
          <p className="mt-2 text-sm">Reparto de la obra</p>
          <p className="mt-6 text-lg">{doc.song}</p>
          {doc.aka ? <p className="text-sm">AKA {doc.aka}</p> : null}
          <p className="text-sm">{doc.sheetDate ? formatDay(doc.sheetDate) : `Creado el ${formatWhen(doc.createdAt)}`}</p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className="border-b border-[#241c14]/20">
                  <th className="py-2 font-medium">Autor</th>
                  <th className="py-2 font-medium">Afiliación</th>
                  <th className="py-2 font-medium">Editorial</th>
                  <th className="py-2 text-right font-medium">%</th>
                </tr>
              </thead>
              <tbody>
                {doc.parties.map((party) => (
                  <tr key={party.id} className="border-b border-[#241c14]/10 align-top">
                    <td className="py-2">
                      {party.name}
                      <span className="block text-xs">{party.role}{party.email ? ` · ${party.email}` : ""}</span>
                    </td>
                    <td className="py-2">{party.affiliation || "—"}</td>
                    <td className="py-2">{party.publisher || "—"}</td>
                    <td className="py-2 text-right">{party.percent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {doc.parties.map((party) => (
              <div key={party.id}>
                <p className="text-xs tracking-wide uppercase">{party.role}</p>
                {party.signedName && party.signedAt ? (
                  <Signed name={party.signedName} at={party.signedAt} />
                ) : (
                  <p className="mt-6 border-t border-[#241c14]/30 pt-2 text-sm">Firma de {party.name}</p>
                )}
              </div>
            ))}
          </div>
        </Paper>
      ) : null}

      {doc.kind === "acuerdo" ? (
        <Paper>
          <h1 className="mt-4 font-serif text-4xl">Acuerdo de trabajo</h1>
          <p className="mt-6 text-lg">{doc.title}</p>
          <p className="mt-4 text-sm">
            {doc.client} encarga el trabajo. {doc.worker} lo realiza.
          </p>
          <p className="mt-4 text-sm">Modalidad: {modeLabel(doc.mode)}.</p>
          {doc.mode !== "porcentaje" ? <p className="text-sm">Tarifa fija: {formatCLP(doc.fee)}.</p> : null}
          {doc.mode !== "fee" ? (
            <p className="text-sm">
              Porcentaje: {doc.percent}% de {doc.percentOf}.
            </p>
          ) : null}
          <h2 className="mt-6 font-serif text-xl">Alcance</h2>
          <p className="mt-2 text-sm whitespace-pre-wrap">{doc.scope}</p>
          <h2 className="mt-6 font-serif text-xl">Entrega</h2>
          <p className="mt-2 text-sm whitespace-pre-wrap">{doc.deliverables}</p>
          <p className="mt-4 text-sm">Fecha de entrega: {formatDay(doc.due)}.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs tracking-wide uppercase">Quien encarga</p>
              {doc.clientSignedName && doc.clientSignedAt ? (
                <Signed name={doc.clientSignedName} at={doc.clientSignedAt} />
              ) : (
                <p className="mt-6 border-t border-[#241c14]/30 pt-2 text-sm">Firma de {doc.client}</p>
              )}
            </div>
            <div>
              <p className="text-xs tracking-wide uppercase">Quien hace el trabajo</p>
              {doc.workerSignedName && doc.workerSignedAt ? (
                <Signed name={doc.workerSignedName} at={doc.workerSignedAt} />
              ) : (
                <p className="mt-6 border-t border-[#241c14]/30 pt-2 text-sm">Firma de {doc.worker}</p>
              )}
            </div>
          </div>
        </Paper>
      ) : null}

      {doc.kind === "comprobante" ? (
        <Paper>
          <h1 className="mt-4 font-serif text-4xl">Comprobante de pago</h1>
          <p className="mt-2 text-sm">{doc.number}</p>
          <dl className="mt-6 grid gap-3 text-sm">
            <div>
              <dt className="text-xs tracking-wide uppercase">Quien paga</dt>
              <dd>{doc.payer}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide uppercase">Quien recibe</dt>
              <dd>{doc.receiver}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide uppercase">Monto</dt>
              <dd className="font-serif text-3xl">{formatMoney(doc.amount, doc.currency)}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide uppercase">Concepto</dt>
              <dd>{doc.concept}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide uppercase">Medio</dt>
              <dd>{doc.method} · {doc.currency || "CLP"}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide uppercase">Fecha</dt>
              <dd>{formatDay(doc.date)}</dd>
            </div>
          </dl>
          <div className="mt-8">
            <p className="text-xs tracking-wide uppercase">Recibí el pago</p>
            {doc.signedName && doc.signedAt ? (
              <Signed name={doc.signedName} at={doc.signedAt} />
            ) : (
              <p className="mt-6 border-t border-[#241c14]/30 pt-2 text-sm">Firma de {doc.receiver}</p>
            )}
          </div>
        </Paper>
      ) : null}

      <section className="no-print grid gap-3">
        <h2 className="font-serif text-2xl">Adjuntos</h2>
        <label className="inline-flex h-11 w-fit cursor-pointer items-center rounded-lg border border-border px-3 text-sm">
          Adjuntar foto
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              try {
                const dataUrl = await compressImage(file)
                addDocFile(doc.id, { id: crypto.randomUUID(), name: file.name, mime: "image/jpeg", dataUrl })
                setFileError("")
              } catch (error) {
                setFileError(error instanceof Error ? error.message : "No pude adjuntar la imagen.")
              }
            }}
          />
        </label>
        {fileError ? <p className="text-sm text-destructive">{fileError}</p> : null}
        {doc.attachments.length === 0 ? <p className="text-sm text-muted-foreground">Este documento no tiene adjuntos.</p> : null}
        <ul className="grid gap-3 sm:grid-cols-2">
          {doc.attachments.map((file) => (
            <li key={file.id} className="grid gap-2">
              <img src={file.dataUrl} alt={file.name} className="max-h-48 w-full rounded-lg object-cover" />
              <div className="flex items-center justify-between gap-2 text-sm">
                <span>{file.name}</span>
                <button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => removeDocFile(doc.id, file.id)}>
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="no-print grid gap-4">
        <p className="text-sm text-muted-foreground">
          Escribes el nombre y queda en el {docKindLabel(doc.kind).toLowerCase()}.
          {isSigned(doc) ? " Este documento ya tiene todas las firmas." : ""}
        </p>
        {doc.kind === "split"
          ? doc.parties.map((party) => (
              <SignRow
                key={party.id}
                label={`Firma de ${party.name}`}
                suggest={party.name}
                done={party.signedName && party.signedAt ? { name: party.signedName, at: party.signedAt } : null}
                onSign={(name) => signSplitParty(doc.id, party.id, name, stamp)}
              />
            ))
          : null}
        {doc.kind === "acuerdo" ? (
          <>
            <SignRow
              label={`Firma de ${doc.client}`}
              suggest={doc.client}
              done={
                doc.clientSignedName && doc.clientSignedAt
                  ? { name: doc.clientSignedName, at: doc.clientSignedAt }
                  : null
              }
              onSign={(name) => signAcuerdo(doc.id, "client", name, stamp)}
            />
            <SignRow
              label={`Firma de ${doc.worker}`}
              suggest={doc.worker}
              done={
                doc.workerSignedName && doc.workerSignedAt
                  ? { name: doc.workerSignedName, at: doc.workerSignedAt }
                  : null
              }
              onSign={(name) => signAcuerdo(doc.id, "worker", name, stamp)}
            />
          </>
        ) : null}
        {doc.kind === "comprobante" ? (
          <SignRow
            label={`Firma de ${doc.receiver}`}
            suggest={doc.receiver}
            done={doc.signedName && doc.signedAt ? { name: doc.signedName, at: doc.signedAt } : null}
            onSign={(name) => signReceipt(doc.id, name, stamp)}
          />
        ) : null}
      </section>
    </div>
  )
}
