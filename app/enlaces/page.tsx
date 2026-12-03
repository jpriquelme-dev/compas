import type { Metadata } from "next"
import { UsefulLinks } from "@/components/useful-links"

export const metadata: Metadata = { title: "Enlaces" }

export default function Page() {
  return <UsefulLinks />
}
