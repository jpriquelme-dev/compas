export const GENEROS = [
  "Reggaetón",
  "Trap",
  "Pop",
  "R&B",
  "Hip hop",
  "Electrónica",
  "Rock",
  "Folclore",
  "Cumbia",
  "Jazz",
] as const

export type Genero = (typeof GENEROS)[number]

export function slugGenero(genre: string): string {
  return genre
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, "-")
}

export function generoFromSlug(slug: string): Genero | null {
  return GENEROS.find((genre) => slugGenero(genre) === slug) ?? null
}
