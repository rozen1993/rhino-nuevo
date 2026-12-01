// Envío del formulario de Contacto (30-11-2026, decisión del dueño: «opción 2»).
// Hace lo mismo que el enviar888.php de la web antigua: manda la consulta a info@rhinoaudiovisuales.com desde la propia
// cuenta de correo de info@ (plan de correo contratado aparte) (SMTP), sin servicios de terceros. Los datos solo pasan por Vercel y por ese correo.
// Lógica pura, separada de la función (consulta.js) para poder probarla sin enviar nada. El guion bajo evita que Vercel
// la publique como una función propia.

export const LIMITS = { nombre: 80, correo: 120, servicio: 60, necesidad: 1500, fecha: 60, lugar: 80, participantes: 6, referencias: 300 };
const LABELS = [['servicio', 'Servicio'], ['fecha', 'Fecha'], ['lugar', 'Lugar'], ['participantes', 'Participantes'], ['referencias', 'Referencias']];
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

/** Variables de entorno del correo (secretas, solo en Vercel). Devuelve null si falta alguna. */
export function smtpConfig(env = process.env) {
  const host = env.RHINO_SMTP_HOST?.trim(), user = env.RHINO_SMTP_USER?.trim(), pass = env.RHINO_SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(env.RHINO_SMTP_PORT || 465);
  return { host, port, secure: port === 465, auth: { user, pass }, to: env.RHINO_MAIL_TO?.trim() || 'info@rhinoaudiovisuales.com' };
}

/** Orígenes desde los que se acepta el formulario: el dominio de producción, sus vistas .vercel.app y la web local. */
export function originAllowed(origin, env = process.env) {
  if (!origin) return false;
  let url;
  try { url = new URL(origin); } catch { return false; }
  const site = (env.RHINO_SITE_URL || '').replace(/\/$/, '');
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
  if (body.privacidad !== true) return { error: 'Falta aceptar la política de privacidad.' };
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

/** Manejador de la función, con el transporte de correo inyectado (en las pruebas, uno falso que no envía nada). */
export function createHandler(makeTransport, env = process.env) {
  return async function handler(req, res) {
    const reply = (status, data) => { res.status(status).setHeader('Cache-Control', 'no-store'); res.json(data); };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, { ok: false, error: 'Método no permitido.' }); }
    if (!originAllowed(req.headers?.origin, env)) return reply(403, { ok: false, error: 'Origen no permitido.' });
    const config = smtpConfig(env);
    if (!config) return reply(503, { ok: false, error: 'El envío no está configurado.' });
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
    const built = buildMail(body);
    // Spam (campo trampa marcado): se responde como si nada, para no dar pistas, y no se envía.
    if (built.spam) return reply(200, { ok: true });
    if (built.error) return reply(400, { ok: false, error: built.error });
    try {
      const { to, ...smtp } = config;
      await makeTransport(smtp).sendMail({ from: `"Web de Rhino" <${smtp.auth.user}>`, to, ...built.mail });
      return reply(200, { ok: true });
    } catch (error) {
      console.error('consulta: no se pudo enviar', error?.code ?? '', error?.responseCode ?? '');
      return reply(502, { ok: false, error: 'No se pudo enviar.' });
    }
  };
}
