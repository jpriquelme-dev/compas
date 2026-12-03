import { CRAFTS, type Craft, type Profile, type PublicProfile, type Role } from "@/lib/types"

export function isCraft(value: string): value is Craft {
  return (CRAFTS as readonly string[]).includes(value)
}

export function craftsFromRole(role: Role | string): Craft[] {
  if (role === "artista") return ["Artista"]
  if (role === "ambos") return ["Productor", "Artista"]
  return ["Productor"]
}

export function legacyRole(roles: Craft[]): Role {
  const artist = roles.includes("Artista") || roles.includes("Instrumentista")
  const other = roles.some((role) => role !== "Artista" && role !== "Instrumentista")
  if (artist && other) return "ambos"
  if (artist) return "artista"
  return "productor"
}

export function splitPersonName(value: string): { firstName: string; lastName: string } {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: "", lastName: "" }
  return { firstName: parts[0] || "", lastName: parts.slice(1).join(" ") }
}

export function legalName(profile: Pick<Profile, "firstName" | "lastName" | "name">): string {
  const full = `${profile.firstName} ${profile.lastName}`.trim()
  return full || profile.name.trim()
}

export function displayName(profile: Pick<Profile, "alias" | "firstName" | "lastName" | "name">): string {
  return profile.alias.trim() || legalName(profile)
}

export function withAlias(legal: string, alias: string): string {
  const name = legal.trim()
  const art = alias.trim()
  if (!name) return art
  if (!art || art.toLowerCase() === name.toLowerCase()) return name
  return `${name} · ${art}`
}

export function publicFlags(value: Partial<PublicProfile> | undefined, base: PublicProfile): PublicProfile {
  const next = { ...base }
  if (!value) return next
  for (const key of Object.keys(next) as (keyof PublicProfile)[]) {
    if (typeof value[key] === "boolean") next[key] = value[key]
  }
  return next
}
