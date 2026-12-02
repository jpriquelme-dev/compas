"use client"

import { Button } from "@/components/ui/button"
import { docKindLabel, docTitle } from "@/lib/docs"
import { downloadDrawnPdf, downloadPdf, receiptPages, splitSheetPages } from "@/lib/pdf"
import { documentLines, documentText, fileSlug, mailHref, smsHref, whatsappHref } from "@/lib/share"
import type { Doc } from "@/lib/types"

export function ShareBar({ doc }: { doc: Doc }) {
  const text = documentText(doc)
  const subject = `${docKindLabel(doc.kind)} · ${docTitle(doc)}`

  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button
        type="button"
        className="h-11"
        onClick={() => {
          const name = `${fileSlug(docTitle(doc))}.pdf`
          if (doc.kind === "split") downloadDrawnPdf(name, splitSheetPages(doc))
          else if (doc.kind === "comprobante") downloadDrawnPdf(name, receiptPages(doc))
          else downloadPdf(name, documentLines(doc))
        }}
      >
        Descargar PDF
      </Button>
      <a className="inline-flex h-11 items-center rounded-lg border border-border px-3 text-sm" href={whatsappHref(text)} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
      <a className="inline-flex h-11 items-center rounded-lg border border-border px-3 text-sm" href={mailHref(subject, text)}>
        Email
      </a>
      <a className="inline-flex h-11 items-center rounded-lg border border-border px-3 text-sm" href={smsHref(text)}>
        Mensaje
      </a>
    </div>
  )
}
