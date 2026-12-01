// Dimensiones reales de una imagen de public/ para los atributos width/height (30-11-2026).
// F6 pide dimensiones reservadas en cada <img>: se leen de la cabecera del archivo en el build, sin escribirlas a mano.
// Con la regla global `img { height: auto }` el atributo solo fija la proporción; el tamaño lo sigue poniendo el CSS.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Astro empaqueta este módulo dentro de dist/.prerender, así que la base es la carpeta del proyecto (donde corre astro).
const PUBLIC = resolve(process.cwd(), 'public') + '/';
const cache = new Map();

function readWebp(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  return null;
}

function readPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47 || buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** @param {string} src ruta pública, p. ej. /media/p05-toma-boda-1024.webp */
export function dims(src) {
  if (!cache.has(src)) {
    const buf = readFileSync(PUBLIC + src.replace(/^\//, ''));
    const size = readWebp(buf) ?? readPng(buf);
    if (!size) throw new Error(`dims: no se pudo leer el tamaño de ${src}`);
    cache.set(src, size);
  }
  return cache.get(src);
}

/** srcset con el ancho REAL de cada archivo (30-11-2026): el número del nombre no siempre es su ancho (p. ej. temporada-navidad-1280 mide 1200). */
export const srcsetOf = (/** @type {string[]} */ paths) => paths.map(path => `${path} ${dims(path).width}w`).join(', ');
