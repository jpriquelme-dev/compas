import { Suspense } from "react"
import { Pending } from "@/components/panel"
import { PersonProfile } from "@/components/person-profile"

export default function Page({ params }: PageProps<"/red/[id]">) {
  return (
    <Suspense fallback={<Pending label="Abriendo el perfil…" />}>
      <PersonProfile params={params} />
    </Suspense>
  )
}
