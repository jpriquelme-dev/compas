import type { Metadata } from "next"
import { ProfileEditor } from "@/components/profile-editor"

export const metadata: Metadata = { title: "Perfil" }

export default function Page() {
  return <ProfileEditor />
}
