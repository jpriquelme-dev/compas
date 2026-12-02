import { Suspense } from "react"
import { Pending } from "@/components/panel"
import { DocRoom } from "@/components/doc-sheet"

export default function Page({ params }: PageProps<"/documentos/[id]">) {
  return (
    <Suspense fallback={<Pending label="Abriendo el documento…" />}>
      <DocRoom params={params} />
    </Suspense>
  )
}
