import contents from '../data/contenido-paginas.json' with { type: 'json' };
import extras from '../data/paginas-extra.json' with { type: 'json' };
import { getBuildConfig, getPage } from './seo.mjs';

// Marcadores editoriales del borrador: nunca deben llegar al HTML.
const MARKER = /\[(?:PENDIENTE|NOTA EDITORIAL|ESPACIO)[^\]]*\]/;

export const hasMarker = text => MARKER.test(text);

/** Página con contenido temporal de maqueta (extra.temporal): nunca entra al artefacto de producción. */
export const hasTemporal = page => Boolean(extras[page.id]?.temporal);

/** Página que se muestra completa en este artefacto: construida y, en producción, además aprobada para publicar y sin
 *  contenido temporal (29-11-2026; aprobación exigida desde el 05-12-2026, auditoría final: antes bastaba con estar
 *  construida, y una página nueva habría salido publicada sin el visto bueno del dueño).
 *  El menú usa esta misma condición que la ruta para no ofrecer como lista una página que sale «en construcción». */
export const isAvailable = page => Boolean(page.implemented) &&
  (getBuildConfig().target !== 'production' || (Boolean(page.publicationApproved) && !hasTemporal(page)));

/** Opción A (decisión del dueño, 30-11-2026): en producción solo se generan y se enlazan las páginas disponibles; las demás
 *  no existen ni aparecen en menú, pie o «Ver también». En la vista de revisión se enlazan todas («en construcción»). */
export const isLinkable = target => {
  const page = typeof target === 'string' ? getPage(target) : target;
  // Servicio en pausa (13-12-2026, decisión del dueño): no se enlaza en ningún artefacto, tampoco en la vista de revisión.
  if (page.enPausa) return false;
  return getBuildConfig().target !== 'production' || isAvailable(page);
};

/**
 * Contenido listo para pintar una página interior.
 * Los espacios de muestra [ESPACIO…] se sustituyen por casos reales (extras.samples) o se omite la sección.
 * Las notas [PENDIENTE…] de una lista solo se quitan: la sección y sus párrafos se conservan (30-11-2026).
 * extra.keepSections: secciones cuyo [ESPACIO…] es solo una foto ilustrativa y no una muestra; se conservan sin él.
 * Cualquier otro marcador detiene el build: la página no puede marcarse como construida sin resolverlo.
 */
export function getPageContent(page) {
  const content = contents.find(entry => entry.id === page.id);
  if (!content) throw new Error(`Falta contenido editorial para ${page.id}`);
  const extra = extras[page.id] ?? {};
  for (const [field, expected] of [['title', page.title], ['h1', page.h1], ['description', page.description]]) {
    if ((content.metadatos[field]?.valor ?? null) !== expected) throw new Error(`${page.id}: ${field} del contenido distinto del registro`);
  }
  // Contenido temporal (27-11-2026, autorizado por el dueño solo para maquetar y mostrar avances): quita las notas
  // [PENDIENTE…] del texto de la ficha y rellena los huecos de muestra con material provisional (extra.temporal.slots).
  // Una página con contenido temporal nunca puede aprobarse para publicar.
  // 30-11-2026: extra.contenido funciona igual que temporal (notas fuera y huecos rellenos), pero con contenido que el dueño
  // aprobó para publicar; solo «temporal» impide la aprobación y saca la página del artefacto de producción.
  const temporal = extra.temporal;
  if (temporal && page.publicationApproved) throw new Error(`${page.id}: tiene contenido temporal y no puede aprobarse para publicar`);
  if (temporal && extra.contenido) throw new Error(`${page.id}: no puede tener a la vez contenido temporal y aprobado`);
  const fill = temporal ?? extra.contenido;
  const tidy = text => fill?.stripPending ? text.replace(/\s*\[PENDIENTE[^\]]*\]/g, '').trim() : text;
  const sections = [];
  for (const [index, section] of content.sections.entries()) {
    // Solo un hueco [ESPACIO…] convierte la sección en «sección de muestra»; una nota [PENDIENTE…] no borra el texto útil.
    const sampleSlot = section.items.some(item => /\[ESPACIO/.test(item)) && !extra.keepSections?.includes(index);
    // 30-11-2026: el dueño puede retirar secciones enteras de la ficha (P32: sin equipo ni trayectoria). Índice original de la ficha.
    if (fill?.omitSections?.includes(index)) continue;
    const slot = fill?.slots?.[String(index)];
    if (sampleSlot && !extra.samples?.length && !slot) continue;
    // 29-11-2026: un hueco temporal también puede traer párrafos provisionales (slot.paragraphs sustituye a los de la ficha)
    // y añadir elementos aunque la ficha no tenga marcador en la lista. Los párrafos que solo eran una nota quedan fuera.
    const clean = { ...section, links: (section.links ?? []).filter(([id]) => isLinkable(id)), paragraphs: slot?.paragraphs ?? section.paragraphs.map(tidy).filter(Boolean),
      items: [...section.items.filter(item => !hasMarker(item)), ...(slot?.items ?? [])],
      samples: sampleSlot && !slot ? extra.samples : [], temporal: Boolean(slot),
      moments: extra.moments?.[String(index)] ?? [] };
    for (const text of [clean.title, ...clean.paragraphs, ...clean.items]) {
      if (hasMarker(text)) throw new Error(`${page.id}: marcador editorial sin resolver en «${clean.title}»`);
    }
    sections.push(clean);
  }
  const intro = fill?.intro ?? tidy(content.intro);
  if (hasMarker(intro) || hasMarker(content.cta ?? '')) throw new Error(`${page.id}: marcador editorial en intro o CTA`);
  const closing = content.cta ? sections.pop() : null;
  return { intro, cta: content.cta, sections, closing, extra };
}
