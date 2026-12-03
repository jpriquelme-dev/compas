"use client"

import { useEffect, useState } from "react"

export function useOwner(): boolean {
  const [owner, setOwner] = useState(false)
  useEffect(() => {
    let live = true
    void fetch("/api/admin/status")
      .then((response) => {
        if (live) setOwner(response.ok)
      })
      .catch(() => {
        if (live) setOwner(false)
      })
    return () => {
      live = false
    }
  }, [])
  return owner
}
