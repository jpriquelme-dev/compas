"use client"

import { useState } from "react"
import { enterDemo, loginAccount, registerAccount, resetPassword } from "@/lib/auth"
import { GoogleButton } from "@/components/google-button"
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
    <div className="grid min-h-svh lg:grid-cols-2">
      <section className="hidden bg-card px-12 py-16 lg:flex lg:flex-col lg:justify-between">
        <p className="font-serif text-2xl">Compás</p>
        <div className="max-w-md">
          <h1 className="font-serif text-5xl tracking-tight">El estudio de la obra, el pago y la gente.</h1>
          <p className="mt-4 text-muted-foreground">
            Splits, acuerdos, comprobantes y la red con la que trabajas. Cada cuenta guarda su escritorio en este
            navegador.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Documentos, conciliación y colaboradores en un solo lugar.</p>
      </section>
      <section className="flex items-center px-5 py-16">
        <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-4">
          <div className="lg:hidden">
            <p className="font-serif text-2xl">Compás</p>
          </div>
          <h2 className="font-serif text-4xl tracking-tight">{title}</h2>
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
          <div className="border-t border-border pt-4">
            <GoogleButton onError={setError} />
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={() => void enterDemo()}>
            Entrar con el perfil demo
          </Button>
        </form>
      </section>
    </div>
  )
}
