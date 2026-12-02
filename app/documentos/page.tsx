import type { Metadata } from "next"
import { DocList } from "@/components/doc-list"

export const metadata: Metadata = { title: "Documentos" }

export default function Page() {
  return <DocList />
}
