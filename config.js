// Configuración de la app. Rellena estos valores siguiendo el README.
// Estas claves van en el navegador de quien usa la app: son claves "públicas"
// (Firebase se protege con las reglas de seguridad; TMDB y OMDb son de solo lectura).
export const CONFIG = {
  firebase: {
    apiKey: "AIzaSyDO1qp2oF8FCFTXpukhoonyZmRf8lLhGbA",
    authDomain: "recomendados-94067.firebaseapp.com",
    projectId: "recomendados-94067",
    appId: "1:410335489398:web:7f3b49e7f4b4075c079e57"
  },
  tmdbKey: "95fe8c79675782797092b13316eab5da",   // TMDB: "API Key" (v3) o "API Read Access Token" (v4)
  omdbKey: "4e757bfd",   // OMDb: clave gratuita (notas de IMDb)
  booksKey: "AIzaSyC3d6pKw8SylsyQcSpiQJ6g-v1CY8mJIRU"   // Opcional: clave de Google Books API (si no, se usa la cuota compartida)
};
