// Versión de los archivos de imagen sustituidos (03-12-2026, pedido del dueño): /media/ se sirve con caché de 7 días
// (vercel.json), así que una imagen nueva con el mismo nombre podía seguir viéndose antigua. Cada cambio de contenido
// estrena nombre: <id>-v2-<tamaño>.webp, <id>-v2-display.webp y menu-<id>-v2.webp. Para una próxima sustitución, subir la versión
// aquí (v3…) y exportar los archivos con ese nombre; el resto del código usa mediaBase() y no hay que tocarlo.
export const MEDIA_VERSION = { redinter: 'v2', bloom: 'v2', adidas: 'v2', tasting: 'v2', kusiwarma: 'v2', perspectivas: 'v2' };
/** Nombre base versionado de una imagen de /media (sin tamaño ni extensión). */
export const mediaBase = (/** @type {string} */ name) => Object.hasOwn(MEDIA_VERSION, name) ? `${name}-${MEDIA_VERSION[name]}` : name;
