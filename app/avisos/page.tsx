"use client"

import Link from "next/link"
import { useEffect, useSyncExternalStore } from "react"
import { formatObra } from "@/lib/format"
import { getNotices, getServerNotices, markNoticesRead, subscribeNotices } from "@/lib/notices"

export default function AvisosPage() {
  const notices = useSyncExternalStore(subscribeNotices, getNotices, getServerNotices)
  useEffect(() => {
    markNoticesRead()
  }, [])

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl">Avisos</h1>
        <p className="mt-2 text-sm text-muted-foreground">Obras nuevas y enlaces de firma. Si el correo queda en espera, el enlace está aquí.</p>
      </div>
      {notices.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay avisos.</p>
      ) : (
        <ul className="grid gap-3">
          {notices.map((notice) => (
            <li key={notice.id} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-sm font-bold">{notice.title}</p>
              <p className="mt-1 text-sm">{notice.body}</p>
              <p className="mt-2 text-xs text-muted-foreground">{formatObra(notice.createdAt)}</p>
              {notice.href ? (
                <Link href={notice.href} className="mt-2 inline-block text-sm font-bold text-primary">
                  Abrir
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
