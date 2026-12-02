"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-4xl">No se pudo abrir esta pantalla.</h1>
      <p className="mt-4 text-muted-foreground">Tus documentos siguen guardados en este navegador.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button type="button" className="h-11" onClick={() => reset()}>
          Reintentar
        </Button>
        <Link href="/" className="inline-flex h-11 items-center text-sm font-medium text-primary">
          Volver al inicio
        </Link>
      </div>
    </div>
  )
}
