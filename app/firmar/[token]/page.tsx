"use client"

import { use } from "react"
import { SignDesk } from "@/components/sign-desk"

export default function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  return <SignDesk token={token} />
}
