import assert from "node:assert/strict"
import test from "node:test"
import { allowedOrigin, decodeProfile, encodeProfile, requestOrigin } from "./spotify-auth.ts"

test("el regreso de Spotify solo acepta este host", () => {
  assert.equal(allowedOrigin("https", "compas.apps.grok.bot"), "https://compas.apps.grok.bot")
  assert.equal(allowedOrigin("http", "compas.apps.grok.bot"), "https://compas.apps.grok.bot")
  assert.equal(allowedOrigin("http", "127.0.0.1:4731"), "http://127.0.0.1:4731")
  assert.equal(allowedOrigin("http", "localhost:3000, compas.apps.grok.bot"), "https://compas.apps.grok.bot")
  assert.equal(allowedOrigin("https", "evil.example"), null)
  const internal = new Request("http://10.0.0.5:3000/api/spotify/start", { headers: { host: "10.0.0.5:3000" } })
  assert.equal(requestOrigin(internal), "https://compas.apps.grok.bot")
})

test("el perfil de Spotify no viaja si viene roto", () => {
  const encoded = encodeProfile({ id: "abc123", email: "isla@estudio.test", name: "Isla" })
  assert.deepEqual(decodeProfile(encoded), { id: "abc123", email: "isla@estudio.test", name: "Isla" })
  assert.equal(decodeProfile("no-es-json"), null)
  assert.equal(decodeProfile(encodeProfile({ id: "x", email: "isla@estudio.test", name: "Isla" })), null)
})
