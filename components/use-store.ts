"use client"

import { getServerSnapshot, getSnapshot, subscribe } from "@/lib/store"
import { useSyncExternalStore } from "react"

export function useStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return { snapshot }
}
