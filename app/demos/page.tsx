import type { Metadata } from "next"
import { SwipeDeck } from "@/components/swipe-deck"

export const metadata: Metadata = { title: "Demos" }

export default function Page() {
  return <SwipeDeck />
}
