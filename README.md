# Compás

App para productores y artistas. Deja por escrito el reparto de una obra, el acuerdo de trabajo y el comprobante de un pago. El perfil junta la bio, los enlaces y los temas de Spotify. La comunidad guarda presets y librerías por género. La red y Descubre quedan vacíos hasta que haya perfiles.

## Cómo se usa

- **Cuenta.** Entras con correo y contraseña, o con Google si el despliegue tiene `GOOGLE_CLIENT_ID`. Al crear la cuenta repites el correo y la contraseña, que pide mayúscula, número y signo. Si olvidaste la contraseña, la eliges de nuevo en este navegador. El estudio de cada cuenta queda ahí.
- **Descubre.** Un mazo con like y paso. Studio y VIP ven quién te dio like y abren el chat cuando el like es mutuo. Hoy no hay perfiles cargados.
- **Planes.** Free es $0, con 2 documentos y 8 likes por día, y 1 demo de hasta 5 MB. Studio cuesta $4.990 al mes y permite 5 demos de 5 MB. VIP cuesta $9.990, incluye el color de acento y no tiene tope de demos. Webpay y PayPal cobran cuando el comercio está conectado. Probar un plan en este navegador no hace un cargo.
- **Ayuda.** Preguntas frecuentes y un chat que responde con esas mismas respuestas.
- **Documentos.** Un splitsheet pide que los porcentajes sumen 100 y baja como formulario, con afiliación, editorial y líneas de firma. Un acuerdo puede ser tarifa fija, porcentaje, o las dos. El comprobante elige moneda (CLP, USD, EUR y otras) y su PDF no lleva el estado de conciliación. Se comparte por WhatsApp, email o mensaje. Se pueden adjuntar fotos.
- **Pagos.** El tablero suma lo recibido, lo conciliado y lo que todavía falta por cuadrar contra las tarifas de los acuerdos. La conciliación se marca en el tablero.
- **Red.** Directorio con perfil, boceto, conexión y Liked. Hoy está vacío. Al dar play se pausa el boceto que estaba sonando.
- **Comunidad.** Foros por género. Un mensaje puede llevar un enlace o un archivo.
- **Perfil.** Nombre, apellido, alias, categorías, foto, galería, bio, IPI, PRO y temas de Spotify. Eliges qué se ve en el perfil público y ves una vista previa. Google y Spotify llevan a completar ese perfil la primera vez. Si la app tiene `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`, también puedes buscar en el catálogo.

Lo que escribes queda en este navegador. La firma es el nombre anotado en el papel: no es una firma electrónica certificada.

## Spotify

Sin credenciales, pega el enlace del tema, el álbum, el artista o la playlist. Con credenciales, la búsqueda usa el flujo client-credentials y no expone el secreto al navegador. Entrar con Spotify usa el mismo cliente: en el panel de Spotify agrega la Redirect URI `https://compas.apps.grok.bot/api/spotify/callback` y, para probar aquí, `http://127.0.0.1:4731/api/spotify/callback`. Copia `.env.example` a `.env.local` y completa los dos valores. No hace falta para probar el resto.

## Publicación

Los cambios de `main` se publican solos cuando un pull request se fusiona en esa rama.

## Correrlo

```bash
npm install
npm run dev
```

El servidor de desarrollo queda en el puerto 4731. `npm test` corre las pruebas del reparto y de los enlaces. `npm run lint` revisa el código.
