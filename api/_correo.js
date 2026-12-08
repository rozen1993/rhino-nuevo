// Envío del formulario de Contacto (30-11-2026, decisión del dueño: «opción 2»).
// Hace lo mismo que el enviar888.php de la web antigua: manda la consulta a info@rhinoaudiovisuales.com desde la propia
// cuenta de correo de info@ (plan de correo contratado aparte) (SMTP), sin servicios de terceros. Los datos solo pasan por Vercel y por ese correo.
// Lógica pura, separada de la función (consulta.js) para poder probarla sin enviar nada. El guion bajo evita que Vercel
// la publique como una función propia.
// 06-12-2026 (pedido del dueño): copia opcional a otro correo (RHINO_MAIL_COPIA) y protecciones contra abuso.
// Las protecciones son un límite de envíos, envíos repetidos y un tiempo mínimo de llenado.
import { createHash } from 'node:crypto';

export const LIMITS = { nombre: 80, correo: 120, servicio: 60, necesidad: 1500, fecha: 60, lugar: 80, participantes: 6, referencias: 300 };
const LABELS = [['servicio', 'Servicio'], ['fecha', 'Fecha'], ['lugar', 'Lugar'], ['participantes', 'Participantes'], ['referencias', 'Referencias']];
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

/** Variables de entorno del correo (secretas, solo en Vercel). Devuelve null si falta alguna. */
export function smtpConfig(env = process.env) {
  const host = env.RHINO_SMTP_HOST?.trim(), user = env.RHINO_SMTP_USER?.trim(), pass = env.RHINO_SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(env.RHINO_SMTP_PORT || 465);
  // Copia oculta (CCO) a hasta 3 correos separados por comas; los no válidos se ignoran.
  const copia = String(env.RHINO_MAIL_COPIA ?? '').split(',').map(s => s.trim()).filter(s => EMAIL.test(s)).slice(0, 3);
  const to = env.RHINO_MAIL_TO?.trim() || 'info@rhinoaudiovisuales.com';
  // Remitente: RHINO_MAIL_FROM si existe (con un servicio de envío como Resend el usuario SMTP no es un correo); si no,
  // el usuario SMTP si es un correo; si tampoco, la dirección de destino.
  const from = [env.RHINO_MAIL_FROM?.trim(), user, to].find(s => s && EMAIL.test(s));
  return { host, port, secure: port === 465, auth: { user, pass }, to, from, copia };
}

/**
 * Protecciones del envío, guardadas en la memoria de la función (06-12-2026). No usan servicios externos ni guardan datos
 * personales: de cada IP solo se guarda la hora de sus envíos, y de cada consulta, una huella SHA-256.
 * Vercel reutiliza la misma instancia mientras recibe tráfico, pero puede abrir varias o reiniciarlas. Por eso el límite
 * frena abusos de una sola persona o de un robot simple, pero no es un tope exacto. Para un tope estricto haría falta
 * un almacén compartido o una regla del firewall de Vercel.
 */
export const GUARD = {
  porIp: 3, ventanaIp: 10 * 60_000,         // hasta 3 envíos por IP cada 10 minutos
  total: 30, ventanaTotal: 60 * 60_000,     // hasta 30 envíos por instancia cada hora
  repetido: 30 * 60_000,                    // la misma consulta no se reenvía durante 30 minutos
  minMs: 3000,                              // un formulario llenado en menos de 3 segundos se trata como robot
};

export function createGuard(opts = GUARD, now = () => Date.now()) {
  const ips = new Map();      // ip -> horas de sus envíos
  let total = [];             // horas de todos los envíos
  const done = new Map();     // huella -> hora en que vence
  const pending = new Set();  // huellas que se están enviando ahora
  const tidy = t => {
    total = total.filter(x => t - x < opts.ventanaTotal);
    for (const [ip, list] of ips) { const kept = list.filter(x => t - x < opts.ventanaIp); kept.length ? ips.set(ip, kept) : ips.delete(ip); }
    for (const [key, until] of done) if (until <= t) done.delete(key);
  };
  return {
    /** 'hecho' si ya se envió, 'en-curso' si se está enviando y null si es nueva. */
    seen(keys) { tidy(now()); return keys.some(k => done.has(k)) ? 'hecho' : keys.some(k => pending.has(k)) ? 'en-curso' : null; },
    /** Segundos de espera si la IP o la instancia superan el límite; 0 si puede enviar. Si puede, cuenta el intento. */
    take(ip) {
      const t = now(); tidy(t);
      const list = ips.get(ip) ?? [];
      if (list.length >= opts.porIp) return Math.ceil((list[0] + opts.ventanaIp - t) / 1000);
      if (total.length >= opts.total) return Math.ceil((total[0] + opts.ventanaTotal - t) / 1000);
      list.push(t); ips.set(ip, list); total.push(t);
      return 0;
    },
    start(keys) { keys.forEach(k => pending.add(k)); },
    finish(keys, ok) { keys.forEach(k => { pending.delete(k); if (ok) done.set(k, now() + opts.repetido); }); },
  };
}

/** IP del visitante según las cabeceras que pone Vercel. */
export function clientIp(headers = {}) {
  const real = String(headers['x-real-ip'] ?? '').trim();
  if (real) return real;
  return String(headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'desconocida';
}

/** Huellas de la consulta: la clave que manda el navegador y el contenido (correo y mensaje), sin guardar el texto. */
export function mailKeys(body, ip) {
  const keys = [];
  if (typeof body?.idem === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(body.idem)) keys.push('k:' + body.idem);
  const content = [ip, String(body?.correo ?? '').trim().toLowerCase(), String(body?.necesidad ?? '').replace(/\s+/g, ' ').trim().toLowerCase()].join('\n');
  keys.push('c:' + createHash('sha256').update(content).digest('hex'));
  return keys;
}

/** Orígenes desde los que se acepta el formulario: el dominio de producción, sus vistas .vercel.app y la web local. */
export function originAllowed(origin, env = process.env) {
  if (!origin) return false;
  let url;
  try { url = new URL(origin); } catch { return false; }
  // Sin RHINO_SITE_URL en Vercel, el dominio oficial (06-12-2026: antes quedaba vacío y la web real habría recibido 403).
  const site = (env.RHINO_SITE_URL || 'https://rhinoaudiovisuales.com').replace(/\/$/, '');
  if (site && url.origin === site) return true;
  if (url.protocol === 'https:' && url.hostname.endsWith('.vercel.app')) return true;
  return url.hostname === '127.0.0.1' || url.hostname === 'localhost';
}

// Una línea de texto: sin saltos ni caracteres de control (evita inyectar cabeceras en el asunto o en «Responder a»).
const line = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
const text = value => String(value ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim();

/**
 * Valida los campos y prepara el correo en texto plano (sin HTML, así nada de lo que escriba el visitante se interpreta).
 * Devuelve { error } o { mail } con subject, text y replyTo.
 */
export function buildMail(body) {
  if (!body || typeof body !== 'object') return { error: 'Datos no válidos.' };
  if (body.botcheck) return { spam: true };
  const f = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    f[key] = key === 'necesidad' || key === 'referencias' ? text(body[key]) : line(body[key]);
    if (f[key].length > max) return { error: `El campo ${key} es demasiado largo.` };
  }
  if (!f.nombre) return { error: 'Falta tu nombre.' };
  if (!EMAIL.test(f.correo)) return { error: 'Falta un correo válido.' };
  if (!f.necesidad) return { error: 'Falta qué necesitas.' };
  if (f.participantes && !/^\d{1,6}$/.test(f.participantes)) return { error: 'El número de participantes no es válido.' };
  if (body.privacidad !== true) return { error: 'Falta marcar la casilla de privacidad.' };
  const extra = LABELS.map(([key, label]) => f[key] && `${label}: ${f[key]}`).filter(Boolean);
  const lines = [
    'Consulta enviada desde el formulario de la web.', '',
    `Nombre: ${f.nombre}`, `Correo de respuesta: ${f.correo}`, ...extra, '',
    'Qué necesita:', f.necesidad,
    ...(body.anuncio === true ? ['', '(Llegó desde un anuncio de Google.)'] : []),
    '', 'Responde a este correo para contestarle directamente.',
  ];
  return { mail: { subject: `Consulta desde la web: ${f.servicio || 'proyecto'} · ${f.nombre}`.slice(0, 160), text: lines.join('\n'), replyTo: `"${f.nombre.replace(/["\\]/g, '')}" <${f.correo}>` } };
}

/**
 * Manejador de la función, con el transporte de correo inyectado (en las pruebas, uno falso que no envía nada).
 * Las protecciones se crean una vez por instancia; las pruebas pasan las suyas con un reloj falso.
 */
export function createHandler(makeTransport, env = process.env, guard = createGuard()) {
  return async function handler(req, res) {
    const reply = (status, data) => { res.status(status).setHeader('Cache-Control', 'no-store'); res.json(data); };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, { ok: false, error: 'Método no permitido.' }); }
    if (!originAllowed(req.headers?.origin, env)) return reply(403, { ok: false, error: 'Origen no permitido.' });
    const config = smtpConfig(env);
    if (!config) return reply(503, { ok: false, error: 'El envío no está configurado.' });
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const built = buildMail(body);
    // Spam (campo trampa marcado o formulario llenado en menos de 3 s): se responde como si nada, para no dar pistas, y no se envía.
    const fast = !(Number(body?.t) >= GUARD.minMs);
    if (built.spam || (!built.error && fast)) return reply(200, { ok: true });
    if (built.error) return reply(400, { ok: false, error: built.error });
    const ip = clientIp(req.headers);
    const keys = mailKeys(body, ip);
    // Doble clic, reintento o reenvío de la misma consulta: no se manda otra vez.
    const seen = guard.seen(keys);
    if (seen === 'hecho') return reply(200, { ok: true, repetido: true });
    if (seen === 'en-curso') return reply(409, { ok: false, error: 'Tu consulta ya se está enviando.' });
    const wait = guard.take(ip);
    if (wait) {
      res.setHeader('Retry-After', String(wait));
      return reply(429, { ok: false, error: 'Se enviaron demasiadas consultas seguidas. Escríbenos por WhatsApp o inténtalo más tarde.' });
    }
    guard.start(keys);
    try {
      const { to, from, copia, ...smtp } = config;
      await makeTransport(smtp).sendMail({ from: `"Web de Rhino" <${from}>`, to, ...(copia.length ? { bcc: copia } : {}), ...built.mail });
      guard.finish(keys, true);
      return reply(200, { ok: true });
    } catch (error) {
      guard.finish(keys, false);
      console.error('consulta: no se pudo enviar', error?.code ?? '', error?.responseCode ?? '');
      return reply(502, { ok: false, error: 'No se pudo enviar.' });
    }
  };
}
