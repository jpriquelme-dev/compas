import type { Metadata } from "next"
import { Desk } from "@/components/desk"

export const metadata: Metadata = {
  title: "Compás",
}

export default function Page() {
  return <Desk />
}
