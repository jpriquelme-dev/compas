"use client"

import { getAuthServerSnapshot, getAuthSnapshot, subscribeAuth } from "@/lib/auth"
import { useSyncExternalStore } from "react"

export function useSession() {
  return useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot)
}
