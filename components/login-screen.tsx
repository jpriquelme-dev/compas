"use client"

import { useState } from "react"
import { enterDemo, loginAccount, registerAccount, resetPassword } from "@/lib/auth"
import { GoogleButton } from "@/components/google-button"
import { SpotifyButton } from "@/components/spotify-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/field"

type Mode = "entrar" | "crear" | "recuperar"

const CHECKS = [
  { label: "8 caracteres", ok: (value: string) => value.length >= 8 },
  { label: "Una mayúscula", ok: (value: string) => /[A-Z]/.test(value) },
  { label: "Un número", ok: (value: string) => /[0-9]/.test(value) },
  { label: "Un signo", ok: (value: string) => /[^A-Za-z0-9]/.test(value) },
]

export function LoginScreen() {
  const [mode, setMode] = useState<Mode>("entrar")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [emailAgain, setEmailAgain] = useState("")
  const [password, setPassword] = useState("")
  const [passwordAgain, setPasswordAgain] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  function switchMode(next: Mode) {
    setMode(next)
    setError("")
    setPassword("")
    setPasswordAgain("")
    setEmailAgain("")
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError("")
    const message =
      mode === "crear"
        ? await registerAccount(name, email, emailAgain, password, passwordAgain)
        : mode === "recuperar"
          ? await resetPassword(email, password, passwordAgain)
          : await loginAccount(email, password)
    setPending(false)
    if (message) setError(message)
  }

  const title = mode === "crear" ? "Crea tu estudio." : mode === "recuperar" ? "Elige una contraseña nueva." : "Entra a tu estudio."

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-12">
      <form onSubmit={submit} className="grid w-full max-w-md gap-4 rounded-lg border border-border bg-card px-5 py-6 sm:px-7">
          <p className="mark text-center text-5xl leading-none text-white">Compás</p>
          <h2 className="text-center text-xl">{title}</h2>
          {mode === "recuperar" ? (
            <p className="text-sm text-muted-foreground">
              La cuenta vive en este navegador, así que la contraseña nueva se guarda aquí.
            </p>
          ) : null}
          {mode === "crear" ? (
            <Field label="Nombre" htmlFor="name">
              <Input id="name" className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
          ) : null}
          <Field label="Correo" htmlFor="email">
            <Input
              id="email"
              className="h-11"
              type="email"
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          {mode === "crear" ? (
            <Field label="Repite el correo" htmlFor="email-again">
              <Input
                id="email-again"
                className="h-11"
                type="email"
                autoComplete="off"
                value={emailAgain}
                onChange={(event) => setEmailAgain(event.target.value)}
              />
            </Field>
          ) : null}
          <Field label={mode === "recuperar" ? "Contraseña nueva" : "Contraseña"} htmlFor="password">
            <Input
              id="password"
              className="h-11"
              type="password"
              autoComplete={mode === "entrar" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {mode !== "entrar" ? (
            <>
              <ul className="grid grid-cols-2 gap-1 text-xs">
                {CHECKS.map((check) => (
                  <li key={check.label} className={check.ok(password) ? "text-primary" : "text-muted-foreground"}>
                    {check.label}
                  </li>
                ))}
              </ul>
              <Field label="Repite la contraseña" htmlFor="password-again">
                <Input
                  id="password-again"
                  className="h-11"
                  type="password"
                  autoComplete="new-password"
                  value={passwordAgain}
                  onChange={(event) => setPasswordAgain(event.target.value)}
                />
              </Field>
            </>
          ) : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="h-11" disabled={pending}>
            {pending ? "Un momento…" : mode === "crear" ? "Crear cuenta" : mode === "recuperar" ? "Guardar contraseña" : "Entrar"}
          </Button>
          {mode === "entrar" ? (
            <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => switchMode("recuperar")}>
              Olvidé mi contraseña
            </button>
          ) : null}
          {mode !== "entrar" ? (
            <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => switchMode("entrar")}>
              Volver a entrar
            </button>
          ) : (
            <button type="button" className="text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => switchMode("crear")}>
              Crear una cuenta
            </button>
          )}
          <div className="grid gap-3 border-t border-border pt-4">
            <SpotifyButton onError={setError} />
            <GoogleButton onError={setError} />
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={() => void enterDemo()}>
            Entrar con el perfil demo
          </Button>
        </form>
    </div>
  )
}
