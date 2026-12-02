import Link from "next/link"

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-4xl">Esa página no existe.</h1>
      <p className="mt-4 text-muted-foreground">Los documentos, los demos y los foros sí.</p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-primary">
        Volver al inicio
      </Link>
    </div>
  )
}
