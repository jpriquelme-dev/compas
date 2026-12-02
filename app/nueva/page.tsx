import type { Metadata } from "next"
import { NewDecision } from "@/components/new-decision"

export const metadata: Metadata = {
  title: "Nueva decisión",
}

export default function Page() {
  return <NewDecision />
}
