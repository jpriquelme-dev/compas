const listeners = new Set<(id: string) => void>()

export function claimPlayback(id: string) {
  for (const listener of listeners) listener(id)
}

export function onPlayback(listener: (id: string) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
