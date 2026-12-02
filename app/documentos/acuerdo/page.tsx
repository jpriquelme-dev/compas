import type { Metadata } from "next"
import { AcuerdoForm } from "@/components/acuerdo-form"

export const metadata: Metadata = { title: "Acuerdo" }

export default function Page() {
  return <AcuerdoForm />
}
