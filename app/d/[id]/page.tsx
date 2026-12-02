import { Suspense } from "react"
import { Pending } from "@/components/panel"
import { Sala } from "@/components/sala"

export default function Page({ params }: PageProps<"/d/[id]">) {
  return (
    <Suspense fallback={<Pending label="Abriendo la sala…" />}>
      <Sala params={params} />
    </Suspense>
  )
}
