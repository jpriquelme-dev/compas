import type { Metadata } from "next"
import { SplitForm } from "@/components/split-form"

export const metadata: Metadata = { title: "Splitsheet" }

export default function Page() {
  return <SplitForm />
}
