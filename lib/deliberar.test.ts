import assert from "node:assert/strict"
import test from "node:test"
import { calibrate, councilCall } from "./calibrar.ts"
import { deliberar } from "./deliberar.ts"
import type { Brief, Decision, Memo } from "./types.ts"

const whatsapp: Brief = {
  title: "¿Apago el WhatsApp de ventas o contrato a alguien para sostenerlo?",
  context:
    "El canal trae el 28% de los cierres del trimestre, casi todos de pymes de regiones. También es el motivo por el que dos personas del equipo pidieron salir del turno. No hay CRM: las conversaciones viven en dos teléfonos. Inmobiliaria Sur dijo que se queda solo si respondemos en el día.",
  stakes: "Si lo apago, el trimestre queda corto unos 11 millones. Si contrato mal, sumo sueldo y el caos sigue. El equipo ya está en el límite.",
  options: [
    { id: "apagar", label: "Apagar WhatsApp y pasar todo a correo y formulario" },
    { id: "contratar", label: "Contratar una persona junior para sostener el canal como está" },
    { id: "acotar", label: "Dejar el canal solo para clientes ya activos, con horario de oficina y una bandeja compartida" },
  ],
  constraints:
    "No hay presupuesto para un sueldo senior. No puedo perder a las dos personas que pidieron salir del turno. Inmobiliaria Sur tiene que tener respuesta el mismo día.",
  goodLooksLike: "El equipo deja de vivir en el teléfono y los cierres de regiones no se caen en este trimestre.",
  horizonDays: 45,
}

test("el caso de ventas inclina a Oficio y Otro por acotar, y Duda se niega", () => {
  const council = deliberar(whatsapp)
  const byRole = Object.fromEntries(council.memos.map((memo) => [memo.role, memo]))
  assert.equal(byRole.oficio.leansToward, "acotar")
  assert.equal(byRole.otro.leansToward, "acotar")
  assert.equal(byRole.duda.leansToward, null)
  assert.match(byRole.oficio.body, /28%|Inmobiliaria Sur|11 millones|dos personas/)
  assert.match(byRole.duda.body, /28%|11 millones/)
  assert.match(byRole.duda.assumption, /28%/)
  assert.match(byRole.otro.body, /teléfono|equipo/i)
  assert.match(council.tension, /Oficio y Otro/)
  assert.match(council.tension, /Duda/)
  assert.ok(council.gaps.some((gap) => /margen/i.test(gap)))
  for (const memo of council.memos) {
    assert.ok(memo.stance.length > 10)
    assert.ok(memo.body.length > 40)
    assert.ok(memo.question.endsWith("?"))
  }
})

test("renunciar sin otra oferta no gana a esperar", () => {
  const council = deliberar({
    title: "¿Renuncio este mes o espero una oferta firmada?",
    context:
      "Llevo once meses en un trabajo que ya no quiero. Mi pareja y yo pagamos el arriendo juntos. No tengo otra oferta escrita, solo conversaciones.",
    stakes: "Si renuncio ya, el arriendo del próximo mes queda en el aire y la tensión se la lleva mi pareja.",
    options: [
      { id: "renuncio", label: "Renunciar ahora y buscar desde fuera" },
      { id: "espero", label: "Esperar a tener una oferta firmada antes de salir" },
    ],
    constraints: "No puedo quedar sin sueldo más de un mes. No voy a pedirle a mi pareja que cubra el arriendo sola.",
    goodLooksLike: "Salir del trabajo sin deuda y sin dejarle el arriendo entero a mi pareja.",
    horizonDays: 60,
  })
  const oficio = council.memos.find((memo) => memo.role === "oficio") as Memo
  const otro = council.memos.find((memo) => memo.role === "otro") as Memo
  const duda = council.memos.find((memo) => memo.role === "duda") as Memo
  assert.equal(oficio.leansToward, "espero")
  assert.equal(otro.leansToward, "espero")
  assert.equal(duda.leansToward, null)
  assert.match(otro.body, /pareja/i)
})

test("dos puertas irreversibles no tienen quórum de Duda", () => {
  const council = deliberar({
    title: "¿Vendo el departamento o me endeudo para ampliarlo?",
    context: "El departamento se quedó chico. Tengo una oferta de compra y un banco dispuesto a prestar. No hay una tercera cotización.",
    stakes: "Es el único techo que tengo. Si me equivoco, no hay otro activo.",
    options: [
      { id: "vendo", label: "Vender el departamento este mes" },
      { id: "deuda", label: "Endeudarme para ampliarlo" },
    ],
    constraints: "No puedo quedar sin un lugar donde vivir en los próximos tres meses.",
    goodLooksLike: "Tener un lugar estable para vivir el próximo año.",
    horizonDays: 90,
  })
  const duda = council.memos.find((memo) => memo.role === "duda") as Memo
  assert.equal(duda.leansToward, null)
  assert.match(duda.stance, /callejón/i)
  assert.match(duda.question, /tercera vía/)
})

test("un brief corto declara lo que le falta", () => {
  const council = deliberar({
    title: "Mudarme de ciudad",
    context: "Estoy cansado de aquí.",
    stakes: "Mi ánimo.",
    options: [
      { id: "si", label: "Mudarme ya" },
      { id: "no", label: "Quedarme" },
    ],
    constraints: "No tengo fecha de inicio en otro trabajo.",
    goodLooksLike: "Estar más tranquilo.",
    horizonDays: 30,
  })
  assert.ok(council.gaps.length >= 2)
  assert.ok(council.memos.every((memo) => memo.body.length > 0))
})

function sealed(input: {
  id: string
  optionId: string
  leans: Array<string | null>
  confidence: number
  verdict: Decision["outcome"] extends infer O ? O extends { verdict: infer V } ? V : never : never
  reviewOn?: string
}): Decision {
  const memos: Memo[] = (["oficio", "duda", "otro"] as const).map((role, index) => ({
    role,
    name: role,
    mandate: role,
    stance: "x",
    body: "x",
    assumption: "x",
    question: "x?",
    leansToward: input.leans[index],
    leanLabel: input.leans[index] ?? "Ninguna",
  }))
  return {
    id: input.id,
    createdAt: "2026-01-01T00:00:00.000Z",
    title: input.id,
    context: "Contexto suficiente para una decisión de prueba, con detalle de fondo.",
    stakes: "Hay plata y personas en juego.",
    options: [
      { id: "a", label: "Opción A con una acción concreta" },
      { id: "b", label: "Opción B con una acción concreta" },
    ],
    constraints: "No hay presupuesto infinito para equivocarme.",
    goodLooksLike: "Que el equipo siga y la caja alcance.",
    horizonDays: 30,
    council: {
      memos,
      tension: "t",
      preMortem: "p",
      gaps: [],
      briefHash: "h",
    },
    signature: {
      optionId: input.optionId,
      because: "Porque así lo veo con lo que tengo hoy.",
      confidence: input.confidence,
      reviewOn: input.reviewOn ?? "2026-02-01",
      signedAt: "2026-01-02T00:00:00.000Z",
    },
    outcome: {
      recordedAt: "2026-02-02T00:00:00.000Z",
      whatHappened: "Pasó lo que tenía que anotarse para juzgar la firma.",
      verdict: input.verdict,
      noteToPastSelf: "Mira el número antes del susto.",
      councilHelp: "en-parte",
    },
    postponements: [],
  }
}

test("la calibración separa acierto, exceso de seguridad y consejo", () => {
  const decisions = [
    sealed({ id: "1", optionId: "a", leans: ["a", "a", null], confidence: 80, verdict: "acerte" }),
    sealed({ id: "2", optionId: "a", leans: ["a", "a", "a"], confidence: 90, verdict: "me-equivoque" }),
    sealed({ id: "3", optionId: "b", leans: ["a", "a", null], confidence: 60, verdict: "acerte" }),
    sealed({ id: "4", optionId: "a", leans: ["a", null, null], confidence: 70, verdict: "no-importaba" }),
  ]
  assert.equal(councilCall(decisions[0]), "a")
  assert.equal(councilCall(decisions[3]), null)
  const report = calibrate(decisions, "2026-03-01")
  assert.equal(report.judged, 3)
  assert.equal(report.hits, 2)
  assert.equal(report.aside, 1)
  assert.equal(report.followed.n, 2)
  assert.equal(report.followed.hits, 1)
  assert.equal(report.overruled.n, 1)
  assert.equal(report.overruled.hits, 1)
  assert.equal(report.meanHit, 70)
  assert.equal(report.meanMiss, 90)
  assert.match(report.lines.join(" "), /seguridad sube/)
  const high = report.bands.find((band) => band.label === "80–100")
  assert.equal(high?.n, 2)
  assert.equal(high?.hits, 1)
})
