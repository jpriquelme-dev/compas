import Link from "next/link"

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-4xl">Esa página no existe.</h1>
      <p className="mt-4 text-muted-foreground">La mesa, el caso y la calibración sí.</p>
      <Link href="/" className="mt-6 inline-block text-sm font-medium text-primary">
        Volver a la mesa
      </Link>
    </div>
  )
}
