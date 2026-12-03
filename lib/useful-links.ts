export type UsefulLink = {
  name: string
  href: string
  note: string
}

export const DISTRIBUTORS: UsefulLink[] = [
  { name: "DistroKid", href: "https://distrokid.com", note: "Sube a las tiendas y cobra el master por tu cuenta." },
  { name: "ONErpm", href: "https://www.onerpm.com", note: "Distribución y publishing para artistas independientes." },
  { name: "Vydia", href: "https://vydia.com", note: "Distribución, derechos del master y monetización de video." },
]

export const MAJORS: UsefulLink[] = [
  { name: "Sony Music", href: "https://www.sonymusic.com", note: "Sello. El master y la distribución de sus artistas." },
  { name: "Warner Chappell", href: "https://www.warnerchappell.com", note: "Editorial. La obra y el publishing, no el sello." },
  { name: "The Orchard", href: "https://www.theorchard.com", note: "Distribuidora de Sony para sellos y artistas." },
]

export const PROS: UsefulLink[] = [
  { name: "ASCAP", href: "https://www.ascap.com", note: "Estados Unidos. Derechos de ejecución de autores y editores." },
  { name: "BMI", href: "https://www.bmi.com", note: "Estados Unidos. Otra sociedad de ejecución." },
  { name: "SESAC", href: "https://www.sesac.com", note: "Estados Unidos. Sociedad de ejecución por invitación." },
  { name: "SCD", href: "https://www.scd.cl", note: "Chile. Sociedad Chilena de Autores e Intérpretes." },
  { name: "SGAE", href: "https://www.sgae.es", note: "España. Autores y editores." },
  { name: "PRS for Music", href: "https://www.prsformusic.com", note: "Reino Unido. Ejecución y mecánica." },
  { name: "SOCAN", href: "https://www.socan.com", note: "Canadá." },
  { name: "SACEM", href: "https://www.sacem.fr", note: "Francia." },
  { name: "SADAIC", href: "https://www.sadaic.org.ar", note: "Argentina." },
]
