// Control del artefacto de LANZAMIENTO (30-11-2026, auditoría final con Claudex).
// check-build.mjs certifica la vista de revisión (todo noindex); este script certifica el build de producción que se va a subir.
// Uso: RHINO_SITE_URL=https://dominio npm run check:release -- <carpeta-del-build>
// Falla si: la home no es indexable; una página aprobada falta, sale «en construcción», tiene title/description/H1 distintos
// del registro, canonical o JSON-LD incorrectos o no está en el sitemap; el sitemap trae URLs no aprobadas; robots.txt bloquea
// o no declara el sitemap; una página publicada enlaza a otra que no se publica; o se generó una página no aprobada.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FORMULARIO_SIN_PRIVACIDAD } from '../src/lib/formulario.mjs';

const dir = process.argv[2];
const origin = (process.env.RHINO_SITE_URL ?? '').replace(/\/$/, '');
if (!dir || !existsSync(join(dir, 'index.html'))) throw new Error('Indica la carpeta del build de producción: npm run check:release -- <carpeta>');
if (!/^https:\/\/[^/]+$/.test(origin)) throw new Error('Falta RHINO_SITE_URL con el dominio canónico (https://…) usado en el build.');

const registry = JSON.parse(readFileSync(new URL('../src/data/page-registry.json', import.meta.url), 'utf8'));
const html = registry.filter(p => p.type === 'html' && typeof p.path === 'string');
const approved = html.filter(p => p.implemented && p.publicationApproved && p.indexable && p.id !== 'P34');
const approvedPaths = new Set(approved.map(p => p.path));
const errors = [];
const fail = msg => errors.push(msg);
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const fileFor = path => join(dir, path === '/' ? 'index.html' : path.replace(/^\//, '') + 'index.html');
const meta = (doc, re) => { const m = doc.match(re); return m ? decode(m[1]) : null; };

if (!approvedPaths.has('/')) fail('La home (P01) no está aprobada: el lanzamiento dejaría el dominio fuera de Google.');

for (const page of approved) {
  const file = fileFor(page.path);
  if (!existsSync(file)) { fail(`${page.id} ${page.path}: falta en el build`); continue; }
  const doc = readFileSync(file, 'utf8');
  const canonical = origin + page.path;
  if (/class="uc-main"|todavía está en rodaje/.test(doc)) fail(`${page.id}: aprobada pero sale «en construcción» (¿contenido temporal?)`);
  const robots = meta(doc, /<meta name="robots" content="([^"]*)"/);
  if (!robots || !/^index\b/.test(robots)) fail(`${page.id}: robots «${robots}», debe ser index`);
  if (meta(doc, /<link rel="canonical" href="([^"]*)"/) !== canonical) fail(`${page.id}: canonical distinto de ${canonical}`);
  if (meta(doc, /<title>(.*?)<\/title>/s) !== page.title) fail(`${page.id}: title distinto del registro`);
  if (page.description && meta(doc, /<meta name="description" content="([^"]*)"/) !== page.description) fail(`${page.id}: description distinta del registro`);
  const h1s = [...doc.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)].map(m => decode(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim());
  if (h1s.length !== 1 || h1s[0] !== page.h1) fail(`${page.id}: H1 ${JSON.stringify(h1s)} ≠ «${page.h1}»`);
  const blocks = [...doc.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  if (blocks.length !== 1) fail(`${page.id}: ${blocks.length} bloques JSON-LD (se espera 1)`);
  for (const [, json] of blocks) {
    try {
      const graph = JSON.parse(json)['@graph'] ?? [];
      const webPage = graph.find(n => n['@type'] === 'WebPage');
      if (webPage?.url !== canonical) fail(`${page.id}: WebPage.url ${webPage?.url} ≠ canonical`);
    } catch (e) { fail(`${page.id}: JSON-LD inválido (${e.message})`); }
  }
  // Enlaces internos a páginas HTML del registro que no se publican en esta tanda (F6: sin enlaces a URLs vacías).
  for (const [, href] of doc.matchAll(/<a\b[^>]*\shref="(\/[^"#?]*)/g)) {
    const target = html.find(p => p.path === href);
    if (target && !approvedPaths.has(href)) fail(`${page.id}: enlaza a ${href} (${target.id}), que no se publica en esta tanda`);
  }
}

// Páginas no aprobadas: no deben existir en el build (opción A del dueño, 30-11-2026). Antes se aceptaban con noindex;
// desde el 05-12-2026 (auditoría final) cualquier archivo de una página sin aprobar hace fallar el lanzamiento.
// Una página aprobada pero no indexable (por ejemplo, una futura /gracias/) sí puede existir, siempre con noindex.
const publishedPaths = new Set(html.filter(p => p.implemented && p.publicationApproved).map(p => p.path));
for (const page of html.filter(p => !approvedPaths.has(p.path))) {
  const file = fileFor(page.path);
  if (!existsSync(file)) continue;
  if (!publishedPaths.has(page.path)) { fail(`${page.id} ${page.path}: no está aprobada y aun así se generó`); continue; }
  const robots = meta(readFileSync(file, 'utf8'), /<meta name="robots" content="([^"]*)"/);
  if (!robots?.startsWith('noindex')) fail(`${page.id}: no indexable y sin noindex`);
}

const sitemap = existsSync(join(dir, 'sitemap.xml')) ? readFileSync(join(dir, 'sitemap.xml'), 'utf8') : '';
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort();
const expected = approved.map(p => origin + p.path).sort();
if (JSON.stringify(locs) !== JSON.stringify(expected)) fail(`sitemap.xml: ${locs.length} URLs, se esperan las ${expected.length} aprobadas`);
const robotsTxt = existsSync(join(dir, 'robots.txt')) ? readFileSync(join(dir, 'robots.txt'), 'utf8') : '';
if (/^Disallow:\s*\/\s*$/m.test(robotsTxt)) fail('robots.txt bloquea todo el sitio');
if (!robotsTxt.includes(`Sitemap: ${origin}/sitemap.xml`)) fail('robots.txt no declara el sitemap');
if (!existsSync(join(dir, 'Brochure.pdf'))) fail('Falta /Brochure.pdf (F6: misma ruta y mayúscula)');
if (!existsSync(join(dir, '404.html'))) fail('Falta la plantilla 404');

// Contacto (30-11-2026): el formulario solo se publica con la Política de privacidad, y entonces debe enviar directo a info@
// por la función propia /api/consulta (correo de info@, variables RHINO_SMTP_* en Vercel).
const contacto = fileFor('/contacto/');
if (existsSync(contacto)) {
  const doc = readFileSync(contacto, 'utf8');
  if (/data-consulta/.test(doc)) {
    if (!/data-envio="\/api\/consulta"/.test(doc)) fail('Contacto: el formulario no envía directo a info@ (faltan RHINO_SMTP_HOST, RHINO_SMTP_USER o RHINO_SMTP_PASS en el build)');
    if (!existsSync(new URL('../api/consulta.js', import.meta.url))) fail('Contacto: falta la función api/consulta.js');
    // 06-12-2026: el dueño decidió publicar el formulario antes que la política (FORMULARIO_SIN_PRIVACIDAD).
    if (!FORMULARIO_SIN_PRIVACIDAD && !existsSync(fileFor('/politica-de-privacidad/'))) fail('Contacto: hay formulario pero la Política de privacidad no se publica');
    if (!existsSync(fileFor('/politica-de-privacidad/')) && /href="\/politica-de-privacidad\/"/.test(doc)) fail('Contacto: la casilla enlaza a una Política de privacidad que no se publica');
  }
}

// Ningún recurso local referenciado puede faltar.
for (const file of readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.html'))) {
  const doc = readFileSync(join(dir, file), 'utf8');
  for (const [, src] of doc.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)) {
    const p = join(dir, src);
    if (!existsSync(p) && !existsSync(join(p, 'index.html'))) fail(`${file}: recurso ausente ${src}`);
  }
}

if (errors.length) {
  console.error(`Artefacto de lanzamiento NO válido (${errors.length} problemas):\n- ` + [...new Set(errors)].join('\n- '));
  process.exit(1);
}
console.log(`Artefacto de lanzamiento válido: ${approved.length} páginas aprobadas e indexables, sitemap y robots coherentes, sin enlaces a páginas no publicadas.`);
