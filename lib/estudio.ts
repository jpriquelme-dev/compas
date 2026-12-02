import type { Decision } from "@/lib/types"

export const estudioResumen =
  "A los 45 días los cierres bajaron 4 puntos, no 28. Las dos personas se quedaron. Sur firmó."

export const ESTUDIO: Decision = {
  id: "estudio",
  createdAt: "2026-08-20T15:00:00.000Z",
  title: "¿Apago el WhatsApp de ventas o contrato a alguien para sostenerlo?",
  context:
    "El canal trae el 28% de los cierres del trimestre, casi todos de pymes de regiones. También es el motivo por el que dos personas del equipo pidieron salir del turno. No hay CRM: las conversaciones viven en dos teléfonos. Inmobiliaria Sur dijo que se queda solo si respondemos en el día.",
  stakes:
    "Si lo apago, el trimestre queda corto unos 11 millones. Si contrato mal, sumo sueldo y el caos sigue. El equipo ya está en el límite.",
  options: [
    { id: "apagar", label: "Apagar WhatsApp y pasar todo a correo y formulario" },
    { id: "contratar", label: "Contratar una persona junior para sostener el canal como está" },
    {
      id: "acotar",
      label: "Dejar el canal solo para clientes ya activos, con horario de oficina y una bandeja compartida",
    },
  ],
  constraints:
    "No hay presupuesto para un sueldo senior. No puedo perder a las dos personas que pidieron salir del turno. Inmobiliaria Sur tiene que tener respuesta el mismo día.",
  goodLooksLike: "El equipo deja de vivir en el teléfono y los cierres de regiones no se caen en este trimestre.",
  horizonDays: 45,
  council: {
    briefHash: "estudio",
    gaps: ["Hay cifras, y ninguna es margen. El número que asusta puede no ser el costo."],
    tension:
      "Oficio y Otro se inclinan por acotar el canal. Duda no firma el 28% como si fuera margen. Si no sabes cuánto de esos 11 millones queda después de atender el canal, firma una prueba de 45 días, no una estrategia.",
    preMortem:
      "Dentro de 45 días el horario existe en un mensaje y las conversaciones siguen en dos teléfonos. Sur escribió una vez y nadie supo quién debía responder. Los cierres bajaron porque «cliente ya activo» nunca se definió.",
    memos: [
      {
        role: "oficio",
        name: "Oficio",
        mandate: "Ejecución, reversibilidad y el costo de esperar.",
        stance: "Ejecutaría acotar el canal: horario de oficina y bandeja compartida.",
        body: "Contratar a un junior es heredarle dos teléfonos y ningún CRM. Apagar el canal le da aire al equipo y rompe una restricción que tú escribiste: Inmobiliaria Sur tiene que tener respuesta el mismo día. Acotar cabe esta semana en las tres restricciones. El horario saca el turno de noche. La bandeja compartida saca la conversación del bolsillo de dos personas. Sur sigue con respuesta en el día.",
        assumption: "Que el 28% no depende de contestar a las once de la noche.",
        question: "¿Cuántos de esos cierres llegaron fuera del horario de oficina en el último mes?",
        leansToward: "acotar",
        leanLabel: "Dejar el canal solo para clientes ya activos, con horario de oficina y una bandeja compartida",
      },
      {
        role: "duda",
        name: "Duda",
        mandate: "La premisa que, si es falsa, tira la decisión.",
        stance: "No firmo el 28% como si fuera margen.",
        body: "Once millones asustan, y el brief no dice cuánto queda después de atender el canal. Si las pymes de regiones traen ticket bajo y dos personas ya pidieron salir, el costo grande puede ser reponer al equipo, no el trimestre. Apagar y contratar se pelean por un número que todavía no es el costo.",
        assumption: "Que los 11 millones son margen y no solo facturación.",
        question: "Si Inmobiliaria Sur se fuera mañana, ¿el canal seguiría justificando el desgaste?",
        leansToward: null,
        leanLabel: "Ninguna, con estas cifras",
      },
      {
        role: "otro",
        name: "Otro",
        mandate: "Quien vive la consecuencia y no redactó el brief.",
        stance: "Para el equipo, el teléfono tiene que dejar de ser su vida.",
        body: "Un buen resultado, en tus palabras, es que el equipo deje de vivir en el teléfono y que los cierres de regiones no se caigan este trimestre. Un junior no protege a las dos personas: les suma a alguien a quien entrenar. Sur necesita una respuesta en el día, no una conversación a medianoche. Acotar es la opción que le habla a los dos.",
        assumption: "Que un horario de oficina alcanza para responderle a Sur el mismo día.",
        question: "¿Puedes decirle al equipo, en una frase, que el turno de noche se acabó?",
        leansToward: "acotar",
        leanLabel: "Dejar el canal solo para clientes ya activos, con horario de oficina y una bandeja compartida",
      },
    ],
  },
  signature: {
    optionId: "acotar",
    because: "Protege al equipo esta semana y no le cierra la puerta a Sur.",
    confidence: 68,
    reviewOn: "2026-10-04",
    signedAt: "2026-08-20T15:10:00.000Z",
  },
  outcome: {
    recordedAt: "2026-10-06T12:00:00.000Z",
    whatHappened:
      "Los cierres de regiones bajaron 4 puntos, no 28. Las dos personas se quedaron. Sur firmó el contrato. No hizo falta contratar.",
    verdict: "acerte",
    noteToPastSelf: "El 28% asustaba más que el dato que faltaba: a qué hora llegaban esos cierres.",
    councilHelp: "si",
  },
  postponements: [],
}
