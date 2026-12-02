# Compás

App para productores y artistas. Deja por escrito el reparto de una obra, el acuerdo de trabajo y el comprobante de un pago. El perfil junta la bio, los enlaces y los temas de Spotify. Hay un foro por género y un mazo de demos de treinta segundos.

## Cómo se usa

- **Documentos.** Un splitsheet pide que los porcentajes sumen 100. Un acuerdo puede ser tarifa fija, porcentaje, o las dos. El comprobante numera el pago. Cada parte anota su nombre en el documento. Desde el navegador se imprime o se guarda como PDF.
- **Perfil.** Pega un enlace de Spotify y el tema suena en la misma página. Si la app tiene `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`, también puedes buscar en el catálogo.
- **Comunidad.** Foros de reggaetón, trap, pop, R&B, hip hop, electrónica, rock, folclore, cumbia y jazz. Se puede publicar una charla, un preset o una librería.
- **Demos.** Aparece un productor de muestra, sus obras y un boceto de 30 segundos. Te interesa o pasas. Hay filtro por género.

Lo que escribes queda en este navegador. La firma es el nombre anotado en el papel: no es una firma electrónica certificada. Los productores del mazo y los mensajes marcados como muestra son ficticios.

## Spotify

Sin credenciales, pega el enlace del tema, el álbum, el artista o la playlist. Con credenciales, la búsqueda usa el flujo client-credentials y no expone el secreto al navegador. Copia `.env.example` a `.env.local` y completa los dos valores. No hace falta para probar el resto.

## Correrlo

```bash
npm install
npm run dev
```

El servidor de desarrollo queda en el puerto 4731. `npm test` corre las pruebas del reparto y de los enlaces. `npm run lint` revisa el código.
