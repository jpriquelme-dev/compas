export function cleanEmail(value: string): string {
  const email = value.trim().toLowerCase()
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ""
  return email
}

export function obraRecipients(people: { name: string; email: string }[], ownerEmail: string) {
  const owner = cleanEmail(ownerEmail)
  const seen = new Set<string>()
  const out: { name: string; email: string }[] = []
  for (const person of people) {
    const email = cleanEmail(person.email)
    if (!email || email === owner || seen.has(email)) continue
    seen.add(email)
    out.push({ name: person.name.trim().slice(0, 80) || email, email })
    if (out.length === 8) break
  }
  return out
}
