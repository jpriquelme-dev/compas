import type { Metadata } from "next"
import { ForumFeed } from "@/components/forum-board"

export const metadata: Metadata = { title: "Comunidad" }

export default function Page() {
  return <ForumFeed />
}
