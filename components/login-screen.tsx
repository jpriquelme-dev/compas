"use client"

import { useState } from "react"
import { loginAccount, registerAccount } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field } from "@/components/field"

export function LoginScreen() {
  const [mode, setMode] = useState<"entrar" | "crear">("entrar")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setPending(true)
    setError("")
    const message =
      mode === "crear" ? await registerAccount(name, email, password) : await loginAccount(email, password)
    setPending(false)
    if (message) setError(message)
  }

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
          <h2 className="font-serif text-4xl tracking-tight">{mode === "crear" ? "Crea tu estudio." : "Entra a tu estudio."}</h2>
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
          <Field label="Contraseña" htmlFor="password" hint="Mínimo 6 caracteres. Queda cifrada en este navegador.">
            <Input
              id="password"
              className="h-11"
              type="password"
              autoComplete={mode === "crear" ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="h-11" disabled={pending}>
            {pending ? "Un momento…" : mode === "crear" ? "Crear cuenta" : "Entrar"}
          </Button>
          <button
            type="button"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={() => {
              setMode(mode === "crear" ? "entrar" : "crear")
              setError("")
            }}
          >
            {mode === "crear" ? "Ya tengo cuenta" : "Crear una cuenta"}
          </button>
        </form>
      </section>
    </div>
  )
}
