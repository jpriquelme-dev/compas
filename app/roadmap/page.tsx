import type { Metadata } from "next"
import { Roadmap } from "@/components/roadmap"

export const metadata: Metadata = { title: "Hoja de ruta" }

export default function Page() {
  return <Roadmap />
}
