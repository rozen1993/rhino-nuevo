import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Contenido temporal de maqueta (29-11-2026): en el artefacto de producción las páginas con «temporal» salen «en construcción»
// y, además, se borran del resultado las imágenes que solo usa ese contenido (extra.temporal.media), como los retratos ficticios.
const sinMediosTemporales = {
  name: 'rhino-sin-medios-temporales',
  hooks: {
    'astro:build:done': ({ dir }) => {
      if ((process.env.RHINO_BUILD_TARGET || 'preview') !== 'production') return;
      const extras = JSON.parse(readFileSync(new URL('./src/data/paginas-extra.json', import.meta.url), 'utf8'));
      const names = Object.values(extras).flatMap(extra => extra?.temporal?.media ?? []);
      const media = fileURLToPath(new URL('media/', dir));
      const removed = readdirSync(media).filter(file => names.some(name => file.startsWith(name + '-')));
      removed.forEach(file => rmSync(media + file));
      const left = readdirSync(media).filter(file => names.some(name => file.startsWith(name + '-')));
      if (left.length) throw new Error(`Quedan imágenes temporales en producción: ${left.join(', ')}`);
      // 30-11-2026: ninguna página publicada puede seguir usando una imagen borrada (p. ej. si se aprueba una página que comparte foto con un temporal).
      const pages = readdirSync(fileURLToPath(dir), { recursive: true }).filter(file => String(file).endsWith('.html'));
      for (const page of pages) {
        const html = readFileSync(new URL(String(page).replaceAll('\\', '/'), dir), 'utf8');
        const broken = removed.filter(file => html.includes('/media/' + file));
        if (broken.length) throw new Error(`${page} usa imágenes temporales borradas de producción: ${broken.join(', ')}`);
      }
      console.log(`[rhino] imágenes temporales fuera de producción: ${removed.length}`);
    },
  },
};

export default defineConfig({ output: 'static', trailingSlash: 'always', devToolbar: {enabled: false}, vite: {plugins: [tailwindcss()]}, integrations: [sinMediosTemporales] });
