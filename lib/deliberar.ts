import type { Brief, Council, Memo, Option, Role } from "@/lib/types"

type Flavor = {
  reversible: boolean
  irreversible: boolean
  statusQuo: boolean
  expands: boolean
  protectsPeople: boolean
  cuts: boolean
}

type Who = {
  subject: string
  object: string
}

type Reading = {
  people: boolean
  money: boolean
  margin: boolean
  figures: string[]
  who: Who
}

const ROLES: Record<Role, { name: string; mandate: string }> = {
  oficio: {
    name: "Oficio",
    mandate: "Ejecución, reversibilidad y el costo de esperar.",
  },
  duda: {
    name: "Duda",
    mandate: "La premisa que, si es falsa, tira la decisión.",
  },
  otro: {
    name: "Otro",
    mandate: "Quien vive la consecuencia y no redactó el brief.",
  },
}

const WHO_RULES: { test: RegExp; who: Who }[] = [
  { test: /\bfamilia\b/, who: { subject: "Tu familia", object: "a tu familia" } },
  { test: /\bhij[oa]s?\b/, who: { subject: "Quien depende de ti", object: "a quien depende de ti" } },
  { test: /\bpareja\b/, who: { subject: "Tu pareja", object: "a tu pareja" } },
  { test: /\bequipo\b/, who: { subject: "El equipo", object: "al equipo" } },
  { test: /\bpacientes?\b/, who: { subject: "El paciente", object: "al paciente" } },
  { test: /\balumn[oa]s?\b/, who: { subject: "El alumno", object: "al alumno" } },
  { test: /\bclientes?\b/, who: { subject: "El cliente", object: "al cliente" } },
  { test: /\busuari[oa]s?\b/, who: { subject: "Quien usa lo que haces", object: "a quien usa lo que haces" } },
  { test: /\bsoci[oa]s?\b/, who: { subject: "Tu socio", object: "a tu socio" } },
]

const DEFAULT_WHO: Who = {
  subject: "Quien vive el resultado",
  object: "a quien vive el resultado",
}

export function briefHash(brief: Brief): string {
  return JSON.stringify({
    t: brief.title.trim(),
    c: brief.context.trim(),
    s: brief.stakes.trim(),
    o: brief.options.map((option) => option.label.trim()),
    k: brief.constraints.trim(),
    g: brief.goodLooksLike.trim(),
    h: brief.horizonDays,
  })
}

export function deliberar(brief: Brief): Council {
  const clean = sanitize(brief)
  const reading = readBrief(clean)
  const oficio = buildOficio(clean, reading)
  const duda = buildDuda(clean, reading)
  const otro = buildOtro(clean, reading)
  const memos = [oficio, duda, otro]

  return {
    memos,
    tension: buildTension(memos),
    preMortem: buildPreMortem(clean, reading, duda),
    gaps: buildGaps(clean, reading),
    briefHash: briefHash(clean),
  }
}

function sanitize(brief: Brief): Brief {
  const horizon = Number.isFinite(brief.horizonDays) ? Math.round(brief.horizonDays) : 30
  return {
    title: collapse(brief.title),
    context: collapse(brief.context),
    stakes: collapse(brief.stakes),
    options: brief.options.map((option) => ({ id: option.id, label: collapse(option.label) })),
    constraints: collapse(brief.constraints),
    goodLooksLike: collapse(brief.goodLooksLike),
    horizonDays: Math.min(3650, Math.max(1, horizon)),
  }
}

function readBrief(brief: Brief): Reading {
  const blob = fold(`${brief.title} ${brief.context} ${brief.stakes} ${brief.constraints} ${brief.goodLooksLike}`)
  return {
    people: /\bequipo\b|\bpersona|\bfamilia\b|\bhij|\bpareja\b|\bcliente|\bsalud\b|\brenunci|\bturno\b|\bgente\b/.test(blob),
    money: /peso|plata|presupuesto|ingreso|factur|margen|sueldo|deuda|millon|lucas|venta|precio|cierre|arriendo/.test(blob),
    margin: /margen|ganancia|utilidad|rentab/.test(blob),
    figures: extractFigures(`${brief.context} ${brief.stakes} ${brief.constraints} ${brief.goodLooksLike} ${brief.options.map((option) => option.label).join(" ")}`),
    who: WHO_RULES.find((rule) => rule.test.test(blob))?.who ?? DEFAULT_WHO,
  }
}

function buildOficio(brief: Brief, reading: Reading): Memo {
  const ranked = rank(brief.options, (option) => scoreOficio(option, brief, reading))
  const viable = ranked.filter((item) => item.score > 0 && !constraintHit(optionText(item.option), brief.constraints))
  const chosen = viable[0]?.option ?? null
  const scene = fragment(brief.context)
  const windowDays = Math.min(7, brief.horizonDays)
  const horizon = `cuando se cumplan los ${brief.horizonDays} días`

  if (!chosen) {
    return memo("oficio", {
      stance: "No ejecutaría ninguna todavía.",
      body: prose([
        scene ? `Parto de lo que contaste: «${scene}»` : "El brief todavía no tiene una escena concreta",
        "Todas las opciones cierran una puerta o piden algo que las restricciones no permiten",
        `En ${windowDays} días yo no anunciaría un plan. Escribiría el criterio con el que vas a mirar esto ${horizon}`,
      ]),
      assumption: "Que el costo de esperar supera al costo de cerrar la puerta equivocada.",
      question: "¿Qué prueba de siete días te daría un dato, y no otra opinión?",
      leansToward: null,
      leanLabel: "Ninguna, todavía",
    })
  }

  const rejected = brief.options.filter((option) => option.id !== chosen.id)
  const contrasts = rejected.map((option) => contrast(option, brief)).filter(Boolean)
  const constraint = relevantConstraint(brief.constraints, rejected)

  return memo("oficio", {
    stance: `Ejecutaría «${chosen.label}».`,
    body: prose([
      scene ? `Parto de lo que contaste: «${scene}»` : null,
      `Se puede poner en marcha dentro de ${windowDays} días y deja un criterio para ${horizon}`,
      contrasts.length ? contrasts.join(" ") : null,
      constraint ? `La restricción que manda, entre las que escribiste, es esta: «${constraint}»` : null,
      `El primer paso es ${firstStep(chosen)}. Si no queda escrito, el plazo llega y solo queda el ánimo`,
    ]),
    assumption: assumptionOficio(chosen),
    question: `Cuando se cumplan los ${brief.horizonDays} días, si no hay una señal concreta, ¿qué haces al día siguiente?`,
    leansToward: chosen.id,
    leanLabel: chosen.label,
  })
}

function buildDuda(brief: Brief, reading: Reading): Memo {
  const stakeLine = fragment(brief.stakes)
  const cited = hardFigures(reading.figures).slice(0, 3)
  const figureList = cited.join(", ")
  const binary = brief.options.length === 2 && brief.options.every((option) => {
    const flavor = flavorOf(option.label)
    return (flavor.irreversible || flavor.cuts) && !flavor.reversible
  })

  if (binary) {
    return memo("duda", {
      stance: "Esto está escrito como un callejón.",
      body: prose([
        `Las dos opciones cierran puertas: «${brief.options[0].label}» y «${brief.options[1].label}»`,
        stakeLine ? `Lo que dices que está en juego: «${stakeLine}»` : null,
        "Una decisión de dos puertas irreversibles suele esconder una tercera que no sonaba lo bastante decisiva",
      ]),
      assumption: "Que las únicas salidas son las dos que escribiste.",
      question: "¿Qué tercera vía descartaste porque no sonaba a decisión?",
      leansToward: null,
      leanLabel: "Ninguna de las dos, así planteadas",
    })
  }

  if (reading.money && !reading.margin) {
    const hasFigures = cited.length > 0
    return memo("duda", {
      stance: hasFigures ? "No firmo con una cifra que todavía no es un costo." : "Hablas de plata y no hay un número.",
      body: prose([
        hasFigures
          ? `En el brief aparecen estas cifras: ${figureList}. Ninguna dice margen`
          : "Hay plata en juego y ningún número para medirla",
        stakeLine ? `Lo que pones en juego: «${stakeLine}»` : null,
        hasFigures
          ? "Hace falta saber qué se conserva y qué se pierde de verdad"
          : "Sin esa cifra, la opción que suena más decidida es solo el susto",
      ]),
      assumption: cited[0]
        ? `Que ${citeFigure(cited[0])} mide lo que de verdad perderías.`
        : "Que la plata que mencionas es el costo real, y no solo el susto.",
      question: hasFigures
        ? "Si separas lo que queda después del costo, ¿la opción que más te asusta sigue siendo la cara?"
        : "¿Cuál es el número que, si lo tuvieras mañana, te haría cambiar de opción?",
      leansToward: null,
      leanLabel: hasFigures ? "Ninguna, con estas cifras" : "Ninguna, hasta tener un número",
    })
  }

  if (reading.figures.length === 0 && (reading.people || reading.money)) {
    return memo("duda", {
      stance: "Falta el dato que haría seria esta firma.",
      body: prose([
        "No hay ninguna cifra. Sin una base, la opción que suena más decidida es la más frágil",
        stakeLine ? `El brief dice que está en juego esto: «${stakeLine}»` : null,
        "Antes de firmar, separa el dato que te asusta del dato que cambiaría la opción",
      ]),
      assumption: "Que el costo que más duele es el que de verdad es más caro.",
      question: "¿Cuál es el número que, si lo tuvieras mañana, te haría cambiar de opción?",
      leansToward: null,
      leanLabel: "Ninguna, hasta tener un número",
    })
  }

  const ranked = rank(brief.options, (option) => scoreDuda(option, brief))
  const top = ranked[0]
  const second = ranked[1]
  const close = second ? top.score - second.score <= 1 : false
  if (!top || top.score <= 0 || close) {
    return memo("duda", {
      stance: "Las opciones están peor separadas de lo que parecen.",
      body: prose([
        stakeLine ? `Parto de lo que está en juego: «${stakeLine}»` : "El brief no separa el costo real",
        "Ninguna opción queda claramente más reversible, ni más barata de deshacer, que las otras",
        "Firmar ahora sería elegir un tono, no una premisa",
      ]),
      assumption: "Que ya sabes qué tendría que ser falso para arrepentirte.",
      question: "¿Qué hecho, escrito en una línea, te haría retirar la firma?",
      leansToward: null,
      leanLabel: "Ninguna con claridad",
    })
  }

  return memo("duda", {
    stance: `Si hay que inclinarse, «${top.option.label}» es la que menos depende de una certeza.`,
    body: prose([
      stakeLine ? `Lo que está en juego: «${stakeLine}»` : null,
      `«${top.option.label}» deja más salida si la premisa principal es falsa`,
      figureList ? `Las cifras que sí diste (${figureList}) todavía hay que leerlas como base, no como prueba` : null,
    ]),
    assumption: `Que «${clip(top.option.label, 80)}» de verdad se puede revertir cuando el dato llegue.`,
    question: "¿Qué tendría que pasar, en concreto, para que esta inclinación sea un error?",
    leansToward: top.option.id,
    leanLabel: top.option.label,
  })
}

function buildOtro(brief: Brief, reading: Reading): Memo {
  const who = reading.who
  const good = fragment(brief.goodLooksLike)
  const ranked = rank(brief.options, (option) => scoreOtro(option, brief, reading))
  const top = ranked[0]
  const chosen = top && top.score > 0 && !constraintHit(optionText(top.option), brief.constraints) ? top.option : null

  if (!chosen) {
    return memo("otro", {
      stance: `${who.subject} no queda a salvo con estas opciones.`,
      body: prose([
        good ? `Un buen resultado, en tus palabras, se ve así: «${good}»` : "Todavía no está escrito cómo se ve un buen resultado para la otra parte",
        `${who.subject} no lee la estrategia. Lee si mañana el costo le sigue cayendo encima`,
        "Como están escritas, las opciones piden aguante o cierran algo que el brief pidió cuidar",
      ]),
      assumption: `Que ${who.object} le parece aceptable esperar a que tú te sientas listo.`,
      question: `¿Qué le dirías ${who.object}, en una frase, el día que firmas?`,
      leansToward: null,
      leanLabel: "Ninguna los cubre",
    })
  }

  return memo("otro", {
    stance: `Para ${who.subject.toLowerCase()}, esta es la opción que menos le carga el costo.`,
    body: prose([
      good ? `Escribiste que un buen resultado se ve así: «${good}»` : null,
      `Es la que más se parece a esa frase, y la que menos le pide ${who.object} que sostenga la duda`,
      `${who.subject} no redactó el brief. Igual vive la firma`,
    ]),
    assumption: `Que esa opción de verdad le saca el costo de encima ${who.object}, y no solo lo reordena.`,
    question: `¿Puedes decirle ${who.object}, en voz alta, por qué esta es la firma?`,
    leansToward: chosen.id,
    leanLabel: chosen.label,
  })
}

function buildTension(memos: Memo[]): string {
  const groups = new Map<string, Memo[]>()
  for (const item of memos) {
    if (!item.leansToward) continue
    const list = groups.get(item.leansToward) ?? []
    list.push(item)
    groups.set(item.leansToward, list)
  }

  const ranked = [...groups.entries()].sort((a, b) => b[1].length - a[1].length)
  const [leaderId, leaders] = ranked[0] ?? []
  const dissenters = memos.filter((item) => item.leansToward !== leaderId)

  if (!leaders || leaders.length === 0) {
    return "No hay quórum. Las tres voces se niegan a inclinarse. El brief todavía mezcla el susto con el dato. Sepáralos antes de firmar."
  }

  if (leaders.length === 3) {
    return `Las tres voces coinciden en «${leaders[0].leanLabel}». La coincidencia no la hace correcta: la hace la menos contradicha por tu propio brief. La firma sigue siendo tuya.`
  }

  if (leaders.length === 2) {
    const dissenter = dissenters[0]
    return `${leaders.map((item) => item.name).join(" y ")} se inclinan por «${leaders[0].leanLabel}». ${dissenter.name} no. Su premisa: ${dissenter.assumption} Si no puedes responderla, la firma es un ánimo.`
  }

  const only = leaders[0]
  const names = dissenters.map((item) => item.name).join(" y ")
  return `Solo ${only.name} toma una opción: «${only.leanLabel}». ${names} se niegan con este brief. Puedes firmar igual. Queda escrito que lo hiciste sin quórum.`
}

function buildPreMortem(brief: Brief, reading: Reading, duda: Memo): string {
  const figure = hardFigures(reading.figures)[0] ?? reading.figures[0]
  return prose([
    `Dentro de ${brief.horizonDays} días esto salió mal`,
    figure
      ? `${citeFigure(figure)} siguió en la mesa, y nadie pudo decir si era pérdida o solo movimiento`
      : "El costo que el brief dejó sin número igual apareció",
    `La premisa que nadie quiso mirar: ${uncap(duda.assumption)}`,
    "La señal aparece en la primera semana, cuando todavía se puede escribir el criterio de éxito",
  ])
}

function buildGaps(brief: Brief, reading: Reading): string[] {
  const gaps: string[] = []
  if (reading.figures.length === 0) {
    gaps.push("No hay ninguna cifra. Duda no puede contrastar una base.")
  } else if (reading.money && !reading.margin) {
    gaps.push("Hay cifras, y ninguna es margen. El número que asusta puede no ser el costo.")
  }
  if (reading.who.subject === DEFAULT_WHO.subject) {
    gaps.push("No está escrito quién se come el costo. Otro habla en abstracto hasta que lo nombres.")
  }
  if (brief.context.length < 120) {
    gaps.push("El contexto es corto. Las voces solo pueden usar lo que está escrito.")
  }
  if (brief.options.some((option) => option.label.length < 12)) {
    gaps.push("Hay una opción escrita como consigna. Una opción es una acción concreta.")
  }
  return gaps
}

function scoreOficio(option: Option, brief: Brief, reading: Reading): number {
  const flavor = flavorOf(option.label)
  let score = 0
  if (flavor.reversible) score += 4
  if (flavor.protectsPeople && reading.people) score += 2
  if (flavor.irreversible) score -= 3
  if (flavor.cuts && flavor.irreversible) score -= 1
  if (constraintHit(option.label, brief.constraints)) score -= 4
  if (flavor.statusQuo && constraintHit(option.label, brief.constraints)) score -= 2
  return score
}

function scoreDuda(option: Option, brief: Brief): number {
  const flavor = flavorOf(option.label)
  let score = 0
  if (flavor.reversible) score += 3
  if (flavor.irreversible) score -= 2
  if (flavor.expands) score -= 1
  if (constraintHit(option.label, brief.constraints)) score -= 3
  return score
}

function scoreOtro(option: Option, brief: Brief, reading: Reading): number {
  const flavor = flavorOf(option.label)
  const blob = fold(`${brief.stakes} ${brief.constraints}`)
  let score = overlap(option.label, brief.goodLooksLike) * 2
  score += overlap(option.label, brief.stakes)
  if (flavor.protectsPeople && reading.people) score += 3
  if (flavor.statusQuo && /sueldo|arriendo|ingreso|deuda/.test(blob)) score += 2
  if (flavor.irreversible && reading.people) score -= 2
  if (constraintHit(option.label, brief.constraints)) score -= 3
  return score
}

function contrast(option: Option, brief: Brief): string {
  const hit = constraintHit(option.label, brief.constraints)
  if (hit) return `«${option.label}» ${hit}.`
  const flavor = flavorOf(option.label)
  if (flavor.irreversible) return `«${option.label}» cierra la puerta antes de que el plazo enseñe algo.`
  if (flavor.expands) return `«${option.label}» agranda el compromiso.`
  if (flavor.statusQuo) return `«${option.label}» deja el costo donde ya está.`
  return `«${option.label}» no le gana en reversibilidad.`
}

function assumptionOficio(option: Option): string {
  const flavor = flavorOf(option.label)
  const name = option.label.length > 72 ? "esa opción" : `«${option.label}»`
  if (flavor.reversible) {
    return `Que ${name} de verdad se puede desarmar si la primera semana no muestra señal.`
  }
  if (flavor.statusQuo) {
    return "Que esperar no esconde un costo mayor que el que ya escribiste."
  }
  return "Que se puede ejecutar con el recurso que el brief dice que sí existe."
}

function firstStep(option: Option): string {
  const flavor = flavorOf(option.label)
  if (flavor.reversible) return "definir qué cuenta como señal de que funciona, y ponerle fecha de corte"
  if (flavor.statusQuo) return "anotar el costo semanal de no moverse, en una cifra"
  if (flavor.expands) return "probar el costo con el recurso que sí existe"
  return "dejar escrito el criterio con el que se va a juzgar"
}

function constraintHit(label: string, constraints: string): string | null {
  const flavor = flavorOf(label)
  const text = fold(constraints)
  const noBudget = /sin presupuesto|no hay presupuesto|no puedo pagar|no hay plata|no alcanza/.test(text)
  const budgetException = /senior|junior|barato|parcial|por horas|medio tiempo/.test(text)
  if (flavor.expands && noBudget && !budgetException) {
    return "pide un recurso que el brief marcó como inexistente"
  }
  if ((flavor.irreversible || flavor.cuts) && /no puedo perder|sin sueldo|sin ingreso|no quedar sin|tienen que seguir|tiene que seguir|tiene que tener|mismo dia|no se puede cortar/.test(text)) {
    return "cierra algo que las restricciones piden mantener"
  }
  if (flavor.statusQuo && /al limite|en el limite|no aguanta|no da mas|ya no da|se quiere ir|pidieron salir|pidio salir/.test(text)) {
    return "prolonga un desgaste que el brief ya nombró"
  }
  return null
}

function relevantConstraint(constraints: string, rejected: Option[]): string {
  const parts = sentences(constraints)
  for (const option of rejected) {
    const hit = parts.find((part) => constraintHit(option.label, part))
    if (hit) return hit.replace(/[.!?…]+$/, "")
  }
  return fragment(constraints)
}

function flavorOf(label: string): Flavor {
  const text = fold(label)
  return {
    reversible: /piloto|probar|prueba|ensayar|temporal|horario|acotar|limitar|pausar|pausa|experimento|bandeja|solo para|solo con|por un mes|por una semana|oferta firmada|esperar a tener/.test(text),
    irreversible: /apagar|cerrar|eliminar|despedir|renunciar|vender|mudar|casar|divorci|endeud|para siempre|nunca mas/.test(text),
    statusQuo: /seguir igual|no hacer|mantener|dejarlo como|posterg|esperar|mas adelante|como esta|sostener/.test(text),
    expands: /contratar|abrir|lanzar|escalar|subir el precio|invertir|comprar|crecer|sumar/.test(text),
    protectsPeople: /equipo|turno|horario|descans|familia|salud|cuidar|compartid|pareja/.test(text),
    cuts: /apagar|cerrar|recortar|bajar|dejar de|sacar|eliminar|reducir|renunciar/.test(text),
  }
}

function rank(options: Option[], score: (option: Option) => number): { option: Option; score: number }[] {
  return options
    .map((option) => ({ option, score: score(option) }))
    .sort((a, b) => b.score - a.score || a.option.label.localeCompare(b.option.label, "es"))
}

function memo(role: Role, fields: Omit<Memo, "role" | "name" | "mandate">): Memo {
  return {
    role,
    name: ROLES[role].name,
    mandate: ROLES[role].mandate,
    ...fields,
  }
}

function optionText(option: Option): string {
  return option.label
}

function hardFigures(figures: string[]): string[] {
  return figures.filter((figure) => /%|por ciento|millon|mil|lucas|peso|dolar|usd|\$/.test(fold(figure)))
}

function citeFigure(figure: string): string {
  return /^\d/.test(figure) ? `el ${figure}` : figure
}

function uncap(text: string): string {
  const trimmed = text.replace(/\.$/, "")
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1)
}

function extractFigures(text: string): string[] {
  const numeric = text.match(/\d+(?:[.,]\d+)?\s*(?:%|por\s?ciento|millones?|mil|lucas|d[ií]as|semanas?|meses|a[nñ]os|personas|horas|pesos)?/gi) ?? []
  const words = text.match(/\b(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}/gi) ?? []
  const kept = [...numeric.filter(keepFigure), ...words]
  const unique: string[] = []
  for (const figure of kept) {
    const clean = collapse(figure)
    if (!unique.some((item) => fold(item) === fold(clean))) unique.push(clean)
  }
  return unique.slice(0, 4)
}

function keepFigure(raw: string): boolean {
  const text = fold(raw)
  if (/%|por ciento|millon|mil|lucas|dia|semana|mes|ano|persona|hora|peso/.test(text)) return true
  const value = Number(text.replace(/[^\d.,]/g, "").replace(",", "."))
  if (Number.isNaN(value)) return false
  if (value >= 1900 && value <= 2100) return false
  return value >= 10
}

function overlap(left: string, right: string): number {
  const target = new Set(tokens(right))
  let count = 0
  for (const token of new Set(tokens(left))) {
    if (target.has(token)) count += 1
  }
  return count
}

const STOP = new Set("que de la el los las un una y o en con por para del se su sus es son como mas no si ya esto esta este esa eso hay ser estan sobre desde hasta cuando donde quien porque pero aunque tambien muy bien solo cada todo toda todos todas".split(" "))

function tokens(text: string): string[] {
  return fold(text).split(/[^a-z0-9%]+/).filter((word) => word.length > 3 && !STOP.has(word))
}

function fragment(text: string, max = 150): string {
  const list = sentences(text)
  if (list.length === 0) return ""
  const withFigure = list.find((sentence) => /\d|%/.test(sentence) || /\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/i.test(sentence))
  const pick = (withFigure ?? list.slice().sort((a, b) => b.length - a.length)[0]).replace(/[.!?…]+$/, "").trim()
  if (pick.length <= max) return pick
  return pick.slice(0, max).replace(/\s+\S*$/, "").replace(/[,:;]$/, "")
}

function sentences(text: string): string[] {
  return collapse(text)
    .split(/(?<=[.!?…])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0)
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).replace(/\s+\S*$/, "")}…`
}

function prose(parts: Array<string | null | undefined | false>): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .map((part) => {
      const trimmed = part.trim()
      return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`
    })
    .join(" ")
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "")
}
