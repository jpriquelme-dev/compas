export function passwordIssues(password: string): string[] {
  const issues: string[] = []
  if (password.length < 8) issues.push("Al menos 8 caracteres.")
  if (!/[A-Z]/.test(password)) issues.push("Una mayúscula.")
  if (!/[0-9]/.test(password)) issues.push("Un número.")
  if (!/[^A-Za-z0-9]/.test(password)) issues.push("Un signo.")
  return issues
}

export function sameEmail(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}
