import type { Metadata } from "next"
import { Network } from "@/components/network"

export const metadata: Metadata = { title: "Red" }

export default function Page() {
  return <Network />
}
