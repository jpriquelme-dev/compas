const OWNER_USER_ID = 375050099
const OWNER_EMAIL = "jpriquelmeespinosa@gmail.com"

export function isAppOwner(viewer: { kind: string; userId?: number; email?: string }): boolean {
  if (viewer.kind !== "person") return false
  if (viewer.userId === OWNER_USER_ID) return true
  return (viewer.email || "").trim().toLowerCase() === OWNER_EMAIL
}
