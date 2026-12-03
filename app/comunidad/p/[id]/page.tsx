import type { Metadata } from "next"
import { PostThread } from "@/components/post-thread"

export const metadata: Metadata = { title: "Post" }

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <PostThread params={params} />
}
