import { Suspense } from "react"
import { Pending } from "@/components/panel"
import { ForumRoom } from "@/components/forum-room"

export default function Page({ params }: PageProps<"/comunidad/[genero]">) {
  return (
    <Suspense fallback={<Pending label="Abriendo el foro…" />}>
      <ForumRoom params={params} />
    </Suspense>
  )
}
