# Recomendados

App web (instalable en el móvil) para apuntar y compartir recomendaciones de libros, series y películas en familia y con amigos.

- **Mi lista**: privada. **Familia**: compartida por todo el grupo. **Recibidas / Enviadas**: recomendaciones entre vosotros. **Descubrir**: sugerencias parecidas a lo que mejor habéis puntuado.
- Carátulas, sinopsis y **plataformas en España** (datos de JustWatch) vía TMDB; nota de **IMDb** vía OMDb; enlace a la ficha de **FilmAffinity**.
- Libros: portada y notas de **Google Books** y **Open Library**, y enlace a **Goodreads**.
- **Nota de la app**: media de los votos de 1 a 5 de todo el grupo.
- Entrada con cuenta de Google o con email y contraseña; acceso solo con **código de invitación**.
- **Importar listas** (texto pegado, .txt o .csv): reconoce si cada título es película, serie o libro y deja revisarlo antes de guardar.

Todo funciona con planes gratuitos: GitHub Pages, Firebase (plan Spark), TMDB y OMDb.

---

## Puesta en marcha (unos 20 minutos, una sola vez)

### 1. Firebase (datos y acceso con Google)

1. Entra en <https://console.firebase.google.com> con tu cuenta de Google y pulsa **Crear proyecto** (por ejemplo `recomendados`). Puedes desactivar Google Analytics.
2. **Authentication** → *Comenzar* → pestaña *Método de inicio de sesión* → activa **Google** (elige tu email de asistencia) → Guardar.
3. **Authentication** → *Configuración* → **Dominios autorizados** → *Añadir dominio* → `TU_USUARIO.github.io`.
4. **Firestore Database** → *Crear base de datos* → ubicación `eur3 (europe-west)` → modo **producción**.
5. **Firestore** → pestaña **Reglas** → borra lo que hay, pega el contenido de [`firestore.rules`](firestore.rules) y pulsa **Publicar**.
6. **Firestore** → pestaña *Datos* → *Iniciar colección* → ID de la colección: `codigos` → ID del documento: **tu código de invitación** (por ejemplo `familia-galarraga-2026`; usa letras, números o guiones, y que no sea fácil de adivinar) → añade un campo cualquiera (por ejemplo `nota` = `familia`) → Guardar.
7. ⚙️ **Configuración del proyecto** → *General* → *Tus apps* → icono **`</>`** (Web) → ponle un nombre → *Registrar app*. Copia de lo que aparece `apiKey`, `authDomain`, `projectId` y `appId`.

### 2. TMDB (carátulas, fichas y plataformas)

1. Crea una cuenta gratuita en <https://www.themoviedb.org/signup>.
2. Ve a <https://www.themoviedb.org/settings/api> → solicita una clave de API (uso **personal / no comercial**).
3. Copia la **API Key** (o el *API Read Access Token*; sirven los dos).

### 3. OMDb (nota de IMDb)

1. Pide una clave gratuita en <https://www.omdbapi.com/apikey.aspx> (plan *FREE*, 1.000 consultas al día).
2. Actívala desde el email que te llega y copia la clave.

### 4. Rellena `config.js`

Edita [`config.js`](config.js) en GitHub (icono del lápiz) y pon los valores:

```js
export const CONFIG = {
  firebase: { apiKey: "…", authDomain: "….firebaseapp.com", projectId: "…", appId: "…" },
  tmdbKey: "…",
  omdbKey: "…",
  booksKey: ""
};
```

Estas claves acaban en el navegador de quien usa la app, y es normal: Firebase está protegido por las reglas y por el código de invitación, y las claves de TMDB y OMDb son solo de lectura.

### 5. Activa GitHub Pages

Repositorio → **Settings** → **Pages** → *Source*: `Deploy from a branch` → rama `main`, carpeta `/ (root)` → Save. En un minuto la app estará en `https://TU_USUARIO.github.io/recomendados/`.

### 6. Entra e invita

1. Abre la app, pulsa **Entrar con Google** y escribe tu nombre y el código de invitación.
2. Pulsa tu nombre (arriba a la derecha) → **Invitar a alguien** → copia o comparte el enlace. Ya lleva el código dentro.
3. En el móvil (Chrome): menú ⋮ → **Añadir a pantalla de inicio** o **Instalar app**.

---

## Notas

- **FilmAffinity y Goodreads** no tienen API pública, así que la app enlaza a sus fichas en vez de mostrar su nota.
- Las plataformas y notas se refrescan solas cuando tienen más de 7 días (al abrir la app o la ficha), y hay un botón **Actualizar** en cada ficha.
- Si alguien deja de deber tener acceso: Firebase → Firestore → `miembros` → borra su documento. Si quieres cambiar el código, borra el documento antiguo en `codigos` y crea otro.
- Lo que pone cada uno en **Mi lista** solo lo puede leer esa persona. Para las notas y la nota de la app, el título (sin tus notas) se guarda en una ficha común del grupo.
- Este producto usa la API de TMDB pero no está avalado ni certificado por TMDB.
