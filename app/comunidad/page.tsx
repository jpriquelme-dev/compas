import type { Metadata } from "next"
import { ForumBoard } from "@/components/forum-board"

export const metadata: Metadata = { title: "Comunidad" }

export default function Page() {
  return <ForumBoard />
}
