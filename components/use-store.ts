"use client"

import { useSyncExternalStore } from "react"
import { getServerSnapshot, getSnapshot, subscribe } from "@/lib/store"

export function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
