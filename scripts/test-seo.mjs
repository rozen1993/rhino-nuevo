import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { site } from '../src/config/site.mjs';
import {
  pages, getPage, validateOrigin, validatePath, validateRegistry, getBuildConfig,
  getSeo, getBreadcrumbs, getSitemapPages, renderSitemap, renderRobots, serializeJsonLd,
  getShortName,
} from '../src/lib/seo.mjs';

const origin = 'https://rhino.example'; // Test fixture, never a production decision.
// Las pruebas de reglas parten de un registro sin aprobaciones, para aprobar en cada una solo lo que necesitan.
// Desde el 01-12-2026 el registro real lleva aprobada la tanda de lanzamiento (opción A); se comprueba aparte.
const clone = () => structuredClone(pages).map(p => ({ ...p, publicationApproved: false }));
// 13-12-2026: P09, P19 y P23 salen de la tanda (servicios en pausa por decisión del dueño); quedan 21 páginas.
const LAUNCH = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P10', 'P12', 'P13', 'P14', 'P15', 'P16', 'P17', 'P18', 'P21', 'P22', 'P24', 'P32', 'P33'];
const approved = (entries, id) => Object.assign(getPage(id, entries), { implemented: true, publicationApproved: true });

test('37 entries preserve exact F6 metadata and distinguish HTML/reserves/404/PDF', () => {
  const source = JSON.parse(readFileSync(new URL('../../docs/seo/fase6-2026-11-04/fichas-37.json', import.meta.url), 'utf8'));
  assert.equal(pages.length, 37);
  assert.equal(pages.filter(p => p.type === 'html').length, 33);
  assert.equal(pages.filter(p => p.type === 'reserva').length, 2);
  assert.deepEqual(pages.filter(p => p.implemented).map(p => p.id),
    ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09', 'P10', 'P12', 'P13', 'P14', 'P15', 'P16', 'P17', 'P18', 'P19', 'P21', 'P22', 'P23', 'P24', 'P32', 'P33', 'P36']);
  // Tanda de lanzamiento aprobada por el dueño el 01-12-2026: las páginas de la opción A que siguen activas.
  assert.deepEqual(pages.filter(p => p.publicationApproved).map(p => p.id), LAUNCH);
  for (const page of pages) {
    const row = source.rows.find(row => row.id === page.id);
    assert.equal(page.path, row.url);
    for (const field of ['title', 'h1', 'description']) assert.equal(page[field], row.metadatos[field].valor);
  }
  assert.equal(getPage('P37').path, '/Brochure.pdf');
  assert.equal(getPage('P36').path, null);
  assert.throws(() => getPage('P99'), /desconocida/);
});

test('public HTTPS origins reject credentials, paths, ports, injection and localhost', () => {
  assert.equal(validateOrigin(null), null);
  assert.equal(validateOrigin('https://rhino.example/'), origin);
  for (const value of ['http://rhino.example', 'https://user:secret@rhino.example', 'https://rhino.example:1234', 'https://rhino.example:443',
    'https://rhino.example/service', 'https://rhino.example?utm_source=x', 'https://rhino.example#hash',
    'https://localhost', 'https://127.0.0.1', 'javascript:alert(1)', '//rhino.example',
    'https://rhino.example/<script>', 'https://rhino.example/../service/', 'https://rhino.example/a/..', 'https://-rhino.example']) {
    assert.throws(() => validateOrigin(value), undefined, value);
  }
});

test('routes cannot normalize unsafe input into another destination', () => {
  for (const path of ['//evil.example/', '/a/../', '/%2e%2e/', '/servicios', '/servicios/?x=1', '/a/#b', '/a\\b/', '/Brochure.pdf/']) {
    assert.throws(() => validatePath(path));
  }
  assert(validatePath('/servicios/video-corporativo/'));
  assert(validatePath('/Brochure.pdf', 'pdf'));
  assert.throws(() => validatePath('/brochure.pdf', 'pdf'));
  assert.throws(() => validatePath('/404/', 'plantilla_404'));
});

test('preview is default; crawler can read its noindex and sitemap remains empty', () => {
  assert.equal(getBuildConfig({}).target, 'preview');
  assert.deepEqual(getBuildConfig({ RHINO_BUILD_TARGET: 'production', RHINO_SITE_URL: origin }), { target: 'production', origin });
  assert.throws(() => getBuildConfig({ RHINO_BUILD_TARGET: 'anything' }), /inválido/);
  const preview = getSeo(getPage('P01'), { origin, target: 'preview' });
  assert.equal(preview.robots, 'noindex, follow');
  assert.equal(preview.canonical, null);
  assert.equal(preview.graph, null);
  assert.equal(preview.image.url, origin + site.socialImage.path);
  const withoutHost = getSeo(getPage('P01'), { origin: null });
  assert.equal(withoutHost.image, null);
  assert(!renderRobots().includes('Disallow: /'));
  assert(!renderRobots().includes('Sitemap:'));
  assert.equal(getSitemapPages().length, 0);
  assert(!renderSitemap().includes('<loc>'));
  assert.throws(() => getSeo(getPage('P01'), { target: 'production', origin: null }), /dominio/);
});

test('production indexes only built approved HTML and emits matching URLs and schema', () => {
  const entries = clone();
  const home = approved(entries, 'P01');
  const config = { origin, target: 'production', registry: entries };
  const seo = getSeo(home, config);
  assert.equal(seo.canonical, origin + '/');
  assert.equal(seo.url, seo.canonical);
  assert.match(seo.robots, /^index, follow/);
  assert.deepEqual(getSitemapPages(config).map(p => p.id), ['P01']);
  assert(renderSitemap(config).includes(`<loc>${seo.canonical}</loc>`));
  assert(renderRobots(config).includes(`Sitemap: ${origin}/sitemap.xml`));
  assert(!renderRobots(config).includes('#'), 'robots.txt de producción sin comentarios internos');
  assert.deepEqual(seo.graph['@graph'].map(p => p['@type']), ['Organization', 'WebSite', 'WebPage']);
  assert.equal(seo.graph['@graph'][0].telephone, '+51965683542');
  assert(!JSON.stringify(seo.graph).match(/aggregateRating|Review|LocalBusiness|ProfessionalService|openingHours|address|price|VideoObject/));
  // Con el registro real (tanda de lanzamiento), el sitemap de producción trae exactamente las aprobadas.
  assert.equal(getSeo(getPage('P01'), { origin, target: 'production' }).canonical, origin + '/');
  assert.deepEqual(getSitemapPages({ origin, target: 'production' }).map(p => p.id), LAUNCH);
});

test('thanks, error, reserves and PDF cannot enter HTML sitemap/canonical by inheritance', () => {
  const entries = clone();
  const thanks = approved(entries, 'P34');
  const error = approved(entries, 'P36');
  const config = { origin, target: 'production', registry: entries };
  for (const page of [thanks, error]) {
    const seo = getSeo(page, config);
    assert.equal(seo.canonical, null);
    assert.equal(seo.graph, null);
    assert.equal(seo.robots, 'noindex, follow');
  }
  assert.deepEqual(getSitemapPages(config), []);
  for (const id of ['P25', 'P26', 'P37']) assert.throws(() => getSeo(getPage(id), config), /No generar HTML/);
  assert.throws(() => getSeo(getPage('P11'), config), /no construida/);
});

test('metadata validation detects duplicates, accidental approvals and unresolved case descriptions', () => {
  let entries = clone();
  getPage('P02', entries).title = getPage('P01').title;
  assert.throws(() => validateRegistry(entries), /title duplicado/);
  entries = clone();
  getPage('P02', entries).description = getPage('P01').description;
  assert.throws(() => validateRegistry(entries), /description duplicado/);
  entries = clone();
  getPage('P02', entries).title = 'x'.repeat(61);
  assert.throws(() => validateRegistry(entries), /límite editorial/);
  entries = clone();
  getPage('P11', entries).publicationApproved = true;
  assert.throws(() => validateRegistry(entries), /sin construir/);
  entries = clone();
  approved(entries, 'P28');
  assert.throws(() => validateRegistry(entries), /Descripción pendiente/);
  entries = clone();
  getPage('P25', entries).implemented = true;
  assert.throws(() => validateRegistry(entries), /reservas/);
  entries = clone();
  getPage('P34', entries).indexable = true;
  assert.throws(() => validateRegistry(entries), /noindex/);
});

test('breadcrumbs only link available parents and structured breadcrumbs match visible route', () => {
  const entries = clone();
  approved(entries, 'P01');
  const service = approved(entries, 'P03');
  const config = { origin, target: 'production', registry: entries };
  assert.deepEqual(getBreadcrumbs(service, config).map(c => c.id), ['P01', 'P03']);
  approved(entries, 'P02');
  const breadcrumbs = getBreadcrumbs(service, config);
  assert.deepEqual(breadcrumbs.map(c => c.id), ['P01', 'P02', 'P03']);
  const graph = getSeo(service, config).graph['@graph'];
  const schema = graph.find(item => item['@type'] === 'BreadcrumbList');
  assert.deepEqual(schema.itemListElement.map(item => item.item), breadcrumbs.map(c => origin + c.path));
  assert.deepEqual(schema.itemListElement.map(item => item.name), breadcrumbs.map(c => c.name));
  assert.deepEqual(breadcrumbs.map(c => c.name), ['Inicio', 'Servicios audiovisuales', 'Producción audiovisual']);
  getPage('P02', entries).parentId = 'P03';
  assert.throws(() => getBreadcrumbs(service, config), /Ciclo/);
});

test('short names drop the brand from the title or fall back to the H1', () => {
  assert.equal(getShortName(getPage('P01')), 'Inicio');
  assert.equal(getShortName(getPage('P04')), 'Video corporativo');
  assert.equal(getShortName(getPage('P19')), 'Show Infantil Navideño');
  assert.equal(getShortName(getPage('P05')), getPage('P05').h1);
  for (const page of pages.filter(p => p.type === 'html')) {
    const name = getShortName(page);
    assert(name.trim() && !/Rhino Audiovisuales$/.test(name) || page.id === 'P32' || page.id === 'P27', `${page.id}: ${name}`);
  }
});

test('Service requires explicit visible evidence and ignores unsupported claims', () => {
  const entries = clone();
  const servicePage = approved(entries, 'P03');
  const config = { origin, target: 'production', registry: entries };
  assert(!getSeo(servicePage, config).graph['@graph'].some(item => item['@type'] === 'Service'));
  const service = getSeo(servicePage, { ...config, service: { confirmedVisible: true, name: servicePage.h1, price: 12 } }).graph['@graph'].find(item => item['@type'] === 'Service');
  assert(service);
  assert(!('price' in service));
  assert.equal(service.provider['@id'], origin + '/#organization');
  const home = approved(entries, 'P01');
  assert.throws(() => getSeo(home, { ...config, service: { confirmedVisible: true, name: 'test' } }), /no autorizado/);
});

test('JSON-LD cannot close its script element and preserves its literal content', () => {
  const data = { name: '</script><script>alert("x")</script>', another: 'a&b\u2028\u2029' };
  const encoded = serializeJsonLd(data);
  assert(!encoded.includes('<'));
  assert(!encoded.includes('&'));
  assert.deepEqual(JSON.parse(encoded), data);
});

test('temporary mock-up content never reaches approval or the production artifact', async () => {
  const { hasTemporal } = await import('../src/lib/content.mjs');
  const extras = JSON.parse(readFileSync(new URL('../src/data/paginas-extra.json', import.meta.url), 'utf8'));
  // 30-11-2026: el dueño aprobó el contenido de P09, P13, P22, P24, P32 y P33 («contenido»); ya no queda ninguna página temporal.
  for (const id of ['P09', 'P13', 'P22', 'P24', 'P32', 'P33']) {
    assert.equal(hasTemporal(getPage(id)), false);
    assert(extras[id].contenido, `${id}: debe tener contenido aprobado`);
  }
  // La guarda sigue activa para cualquier página que vuelva a llevar «temporal».
  const content = readFileSync(new URL('../src/lib/content.mjs', import.meta.url), 'utf8');
  assert.match(content, /temporal && page\.publicationApproved\) throw/);
  assert.match(readFileSync(new URL('../src/lib/seo.mjs', import.meta.url), 'utf8'), /publicationApproved && extras\[page\.id\]\?\.temporal/);
  const slug = readFileSync(new URL('../src/pages/[...slug].astro', import.meta.url), 'utf8');
  assert.match(slug, /production && hasTemporal\(page\)/);
  assert.match(readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8'), /temporal\?\.media/);
  // Nosotros no muestra nombres ni rostros (decisión del dueño, 30-11-2026).
  const layouts = JSON.parse(readFileSync(new URL('../src/data/maquetas-v4.json', import.meta.url), 'utf8'));
  assert(!JSON.stringify(layouts.P32).includes('p32-persona'));
  assert(!layouts.P32.sections.some(block => block.type === 'equipo' || block.type === 'hitos'));
});

test('a [PENDIENTE…] note never deletes a section; only [ESPACIO…] sample slots can (30-11-2026)', async () => {
  const { getPageContent } = await import('../src/lib/content.mjs');
  const titles = id => getPageContent(getPage(id)).sections.map(s => s.title);
  assert(titles('P06').some(t => t.startsWith('Podcast')), 'P06 pierde el bloque de podcast');
  assert(!titles('P06').some(t => t.startsWith('Dos muestras')), 'P06 muestra una sección de muestras vacía');
  assert(titles('P16').includes('Montaje, pruebas y asistencia'), 'P16 pierde montaje y asistencia');
  assert(titles('P18').includes('Perfil y muestra del conductor'), 'P18 pierde el perfil del conductor');
});

test('option A: production never links or generates unpublished pages (30-11-2026)', async () => {
  const { isLinkable } = await import('../src/lib/content.mjs');
  const saved = { target: process.env.RHINO_BUILD_TARGET, site: process.env.RHINO_SITE_URL };
  try {
    for (const id of ['P11', 'P20', 'P27', 'P35']) assert.equal(isLinkable(id), true, `${id}: en revisión se enlaza («en construcción»)`);
    process.env.RHINO_BUILD_TARGET = 'production'; process.env.RHINO_SITE_URL = 'https://www.example.com';
    for (const id of ['P11', 'P20', 'P27', 'P28', 'P35']) assert.equal(isLinkable(id), false, `${id}: no se publica`);
    for (const id of ['P09', 'P19', 'P23']) assert.equal(isLinkable(id), false, `${id}: en pausa`);
    for (const id of ['P02', 'P16', 'P32', 'P33']) assert.equal(isLinkable(id), true, `${id}: se publica`);
  } finally {
    for (const [key, value] of [['RHINO_BUILD_TARGET', saved.target], ['RHINO_SITE_URL', saved.site]]) value === undefined ? delete process.env[key] : process.env[key] = value;
  }
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.match(read('../src/components/PageLink.astro'), /if \(!linkable && !fallbackHref\) throw/);
  assert.match(read('../src/pages/[...slug].astro'), /!production \|\| isAvailable\(page\)/);
  assert.match(read('../scripts/check-release.mjs'), /data-envio/);
});

test('production requires publication approval, not just a built page (05-12-2026)', async () => {
  const { isAvailable, isLinkable } = await import('../src/lib/content.mjs');
  const pendiente = { ...getPage('P06'), publicationApproved: false };
  const saved = { target: process.env.RHINO_BUILD_TARGET, site: process.env.RHINO_SITE_URL };
  try {
    assert.equal(isAvailable(pendiente), true, 'en revisión se muestra completa');
    assert.equal(isLinkable(pendiente), true, 'en revisión se enlaza');
    process.env.RHINO_BUILD_TARGET = 'production'; process.env.RHINO_SITE_URL = 'https://www.example.com';
    assert.equal(isAvailable(pendiente), false, 'construida pero sin aprobar: no se genera en producción');
    assert.equal(isLinkable(pendiente), false, 'construida pero sin aprobar: no se enlaza en producción');
    assert.equal(isAvailable(getPage('P06')), true, 'P06 aprobada sí se genera');
  } finally {
    for (const [key, value] of [['RHINO_BUILD_TARGET', saved.target], ['RHINO_SITE_URL', saved.site]]) value === undefined ? delete process.env[key] : process.env[key] = value;
  }
  assert.match(readFileSync(new URL('../scripts/check-release.mjs', import.meta.url), 'utf8'), /no está aprobada y aun así se generó/);
});

test('contact form mail function validates, blocks spam and never sends HTML (30-11-2026)', async () => {
  const { buildMail, createHandler, originAllowed } = await import('../api/_correo.js');
  const good = { nombre: 'Ana', correo: 'ana@example.com', servicio: 'Catering corporativo', necesidad: 'Almuerzo para 40\npersonas', participantes: '40', privacidad: true, anuncio: true, t: 5000 };
  const built = buildMail(good);
  assert.equal(built.error, undefined);
  assert.match(built.mail.text, /Nombre: Ana[\s\S]*Participantes: 40[\s\S]*Almuerzo para 40\npersonas[\s\S]*anuncio de Google/);
  assert.equal(built.mail.replyTo, '"Ana" <ana@example.com>');
  assert(!/[\r\n]/.test(buildMail({ ...good, nombre: 'Ana\r\nBcc: x@y.com', servicio: 'a\nb' }).mail.subject), 'sin saltos en el asunto');
  assert.match(buildMail({ ...good, correo: 'ana@example.com\nBcc: x@y.com' }).error, /correo/);
  assert.match(buildMail({ ...good, privacidad: false }).error, /privacidad/);
  assert.match(buildMail({ ...good, necesidad: 'x'.repeat(1501) }).error, /largo/);
  assert.equal(buildMail({ ...good, botcheck: 'on' }).spam, true);
  assert(originAllowed('https://rhino.vercel.app', {}) && !originAllowed('https://otro.com', {}) && !originAllowed(undefined, {}));
  assert(originAllowed('https://rhinoaudiovisuales.com', {}), 'sin RHINO_SITE_URL: el dominio oficial se acepta');
  assert(!originAllowed('https://www.rhinoaudiovisuales.com.otro.com', {}));
  assert(originAllowed('https://www.rhinoaudiovisuales.com', { RHINO_SITE_URL: 'https://www.rhinoaudiovisuales.com' }));

  const env = { RHINO_SMTP_HOST: 'mail.example.com', RHINO_SMTP_USER: 'info@rhinoaudiovisuales.com', RHINO_SMTP_PASS: 'x' };
  const call = async (handler, req) => { const out = {}; const res = { status(c) { out.status = c; return res; }, setHeader() { return res; }, json(d) { out.body = d; } }; await handler(req, res); return out; };
  const sent = []; let smtpSeen;
  const handler = createHandler(smtp => { smtpSeen = smtp; return { sendMail: async mail => { sent.push(mail); } }; }, env);
  const req = body => ({ method: 'POST', headers: { origin: 'https://rhino.vercel.app' }, body });
  assert.deepEqual(await call(handler, req(good)), { status: 200, body: { ok: true } });
  assert.equal(sent[0].to, 'info@rhinoaudiovisuales.com');
  assert.equal(sent[0].html, undefined);
  assert.deepEqual([smtpSeen.port, smtpSeen.secure], [465, true]);
  assert.equal((await call(handler, req({ ...good, botcheck: 'on' }))).body.ok, true);
  assert.equal(sent.length, 1, 'el spam no se envía');
  assert.equal((await call(handler, req({ ...good, correo: 'mal' }))).status, 400);
  assert.equal((await call(handler, { ...req(good), headers: { origin: 'https://otro.com' } })).status, 403);
  assert.equal((await call(handler, { method: 'GET', headers: {} })).status, 405);
  assert.equal((await call(createHandler(() => ({ sendMail: async () => { throw new Error('smtp'); } }), env), req(good))).status, 502);
  assert.equal((await call(createHandler(() => null, {}), req(good))).status, 503);
});

test('contact form: copy, rate limit, duplicates and fill time (06-12-2026)', async () => {
  const { createHandler, createGuard, smtpConfig, mailKeys, clientIp } = await import('../api/_correo.js');
  const env = { RHINO_SMTP_HOST: 'mail.example.com', RHINO_SMTP_USER: 'info@rhinoaudiovisuales.com', RHINO_SMTP_PASS: 'x', RHINO_MAIL_COPIA: ' prueba@example.com , no-valido, ' };
  assert.deepEqual(smtpConfig(env).copia, ['prueba@example.com'], 'copia: solo correos válidos');
  assert.deepEqual(smtpConfig({ ...env, RHINO_MAIL_COPIA: '' }).copia, []);
  assert.equal(smtpConfig(env).from, 'info@rhinoaudiovisuales.com', 'sin RHINO_MAIL_FROM: el usuario SMTP');
  assert.equal(smtpConfig({ ...env, RHINO_SMTP_USER: 'resend', RHINO_MAIL_FROM: 'info@rhinoaudiovisuales.com' }).from, 'info@rhinoaudiovisuales.com', 'Resend: remitente propio');
  assert.equal(smtpConfig({ ...env, RHINO_SMTP_USER: 'resend' }).from, 'info@rhinoaudiovisuales.com', 'usuario que no es correo: cae al destino');
  assert.equal(clientIp({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }), '1.2.3.4');
  assert.equal(clientIp({ 'x-real-ip': '5.6.7.8', 'x-forwarded-for': '1.2.3.4' }), '5.6.7.8');
  assert(!mailKeys({ correo: 'a@b.co', necesidad: 'hola' }, '1.1.1.1').some(k => k.includes('hola')), 'la huella no guarda el texto');

  let clock = 1_000_000;
  const guard = createGuard(undefined, () => clock);
  const sent = [];
  let fail = false;
  const handler = createHandler(() => ({ sendMail: async mail => { if (fail) throw new Error('smtp'); sent.push(mail); } }), env, guard);
  const call = async (body, ip = '1.1.1.1') => { const out = {}; const res = { status(c) { out.status = c; return res; }, setHeader(k, v) { (out.headers ??= {})[k] = v; return res; }, json(d) { out.body = d; } };
    await handler({ method: 'POST', headers: { origin: 'https://rhino.vercel.app', 'x-forwarded-for': ip }, body }, res); return out; };
  const base = { nombre: 'Ana', correo: 'ana@example.com', necesidad: 'Consulta 1', privacidad: true, t: 5000 };

  assert.equal((await call({ ...base, t: 800 })).body.ok, true);
  assert.equal(sent.length, 0, 'llenado en menos de 3 s: no se envía');
  assert.equal((await call({ ...base, t: undefined })).body.ok, true);
  assert.equal(sent.length, 0, 'sin tiempo de llenado: no se envía');

  assert.deepEqual((await call({ ...base, idem: 'clave-0001' })).body, { ok: true });
  assert.deepEqual(sent[0].bcc, ['prueba@example.com'], 'la copia va en copia oculta');
  assert.equal(sent[0].to, 'info@rhinoaudiovisuales.com');
  assert.equal(sent[0].from, '"Web de Rhino" <info@rhinoaudiovisuales.com>');
  assert.deepEqual((await call({ ...base, idem: 'clave-0001' })).body, { ok: true, repetido: true }, 'misma clave: no se reenvía');
  assert.deepEqual((await call({ ...base, idem: 'clave-0002' })).body, { ok: true, repetido: true }, 'mismo contenido con otra clave: no se reenvía');
  assert.equal(sent.length, 1);

  fail = true;
  assert.equal((await call({ ...base, necesidad: 'Consulta 2', idem: 'clave-0003' })).status, 502);
  fail = false;
  assert.deepEqual((await call({ ...base, necesidad: 'Consulta 2', idem: 'clave-0003' })).body, { ok: true }, 'tras un fallo, el reintento sí se envía');
  assert.equal(sent.length, 2);

  const limited = await call({ ...base, necesidad: 'Consulta 3', idem: 'clave-0004' });
  assert.equal(limited.status, 429, 'cuarto intento de la misma IP en 10 minutos: límite');
  assert(Number(limited.headers['Retry-After']) > 0);
  assert.equal((await call({ ...base, necesidad: 'Consulta 3', idem: 'clave-0004' }, '2.2.2.2')).status, 200, 'otra IP sí puede');
  clock += 10 * 60_000 + 1;
  assert.equal((await call({ ...base, necesidad: 'Consulta 4', idem: 'clave-0005' })).status, 200, 'pasada la ventana, la IP vuelve a poder');

  const g2 = createGuard({ porIp: 99, ventanaIp: 60_000, total: 2, ventanaTotal: 60_000, repetido: 60_000, minMs: 3000 }, () => 0);
  assert.equal(g2.take('a'), 0); assert.equal(g2.take('b'), 0); assert(g2.take('c') > 0, 'tope total por instancia');
  g2.start(['k:x']); assert.equal(g2.seen(['k:x']), 'en-curso'); g2.finish(['k:x'], false); assert.equal(g2.seen(['k:x']), null);
});
