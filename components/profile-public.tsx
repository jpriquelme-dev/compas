import { CRAFTS, type Craft, type Profile, type PublicProfile } from "@/lib/types"
import { legalName } from "@/lib/identity"
import { cn } from "@/lib/utils"

const FLAGS: { key: keyof PublicProfile; label: string }[] = [
  { key: "legal", label: "Nombre real" },
  { key: "alias", label: "Nombre artístico" },
  { key: "photo", label: "Foto" },
  { key: "city", label: "Ciudad" },
  { key: "bio", label: "Bio" },
  { key: "roles", label: "Categorías" },
  { key: "links", label: "Enlaces" },
  { key: "ipi", label: "IPI" },
  { key: "pro", label: "PRO" },
  { key: "tracks", label: "Tracks" },
  { key: "demos", label: "Demos" },
]

export function CraftPicker({ roles, onChange }: { roles: Craft[]; onChange: (roles: Craft[]) => void }) {
  function toggle(craft: Craft) {
    onChange(roles.includes(craft) ? roles.filter((item) => item !== craft) : [...roles, craft])
  }
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Categorías">
      {CRAFTS.map((craft) => {
        const on = roles.includes(craft)
        return (
          <button
            key={craft}
            type="button"
            aria-pressed={on}
            className={cn("h-10 rounded-full px-3 text-sm", on ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground")}
            onClick={() => toggle(craft)}
          >
            {craft}
          </button>
        )
      })}
    </div>
  )
}

export function PublicSwitches({
  value,
  onChange,
}: {
  value: PublicProfile
  onChange: (value: PublicProfile) => void
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Qué se ve en el perfil público">
      {FLAGS.map((flag) => {
        const on = value[flag.key]
        return (
          <button
            key={flag.key}
            type="button"
            aria-pressed={on}
            className={cn("h-10 rounded-full px-3 text-sm", on ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground")}
            onClick={() => onChange({ ...value, [flag.key]: !on })}
          >
            {flag.label}
          </button>
        )
      })}
    </div>
  )
}

export function PublicPreview({ profile }: { profile: Profile }) {
  const flags = profile.publicProfile
  const legal = legalName(profile)
  const title = flags.alias && profile.alias.trim() ? profile.alias.trim() : flags.legal && legal ? legal : "Tu perfil"
  const links = [profile.links.instagram, profile.links.soundcloud, profile.links.web].filter(Boolean)
  return (
    <aside className="rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">Perfil público</p>
      <div className="mt-4 grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-3">
        {flags.photo && profile.photo ? (
          <img src={profile.photo} alt="" className="size-16 rounded-full object-cover" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full bg-[#242c32] text-xl">{title.slice(0, 1) || "C"}</span>
        )}
        <div className="min-w-0">
          <h2 className="text-2xl leading-tight break-words">{title}</h2>
          {flags.legal && legal && title !== legal ? <p className="break-words text-sm text-muted-foreground">{legal}</p> : null}
          {flags.city && profile.city ? <p className="break-words text-sm text-muted-foreground">{profile.city}</p> : null}
        </div>
      </div>
      {flags.roles && profile.roles.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {profile.roles.map((role) => (
            <li key={role} className="rounded-full bg-[#242c32] px-2.5 py-1 text-xs break-words">
              {role}
            </li>
          ))}
        </ul>
      ) : null}
      {flags.bio && profile.bio ? <p className="mt-3 text-sm text-muted-foreground">{profile.bio}</p> : null}
      {flags.pro && profile.pro ? <p className="mt-3 text-sm">PRO {profile.pro}</p> : null}
      {flags.ipi && profile.ipi ? <p className="text-sm text-muted-foreground">IPI {profile.ipi}</p> : null}
      {flags.links && links.length > 0 ? <p className="mt-3 text-sm">{links.join(" · ")}</p> : null}
      {flags.tracks ? <p className="mt-3 text-sm text-muted-foreground">{profile.tracks.length === 1 ? "1 track" : `${profile.tracks.length} tracks`}</p> : null}
      {flags.demos ? <p className="text-sm text-muted-foreground">{profile.demos.length === 1 ? "1 demo" : `${profile.demos.length} demos`}</p> : null}
      <p className="mt-4 text-xs text-muted-foreground">Así te verían. El nombre de la ficha es {title}.</p>
    </aside>
  )
}
