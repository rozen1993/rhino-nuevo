/** Public facts and build defaults. This file does not authorize publication. */
export const site = Object.freeze({
  name: 'Rhino Audiovisuales',
  language: 'es-PE',
  locale: 'es_PE',
  // Decisión del dueño (01-12-2026): dominio sin www. La web antigua ya redirigía www → sin www y Search Console tiene
  // los clics en el host sin www. En Vercel, www redirige aquí.
  canonicalOrigin: 'https://rhinoaudiovisuales.com',
  telephone: '+51965683542',
  whatsapp: '51965683542',
  email: 'info@rhinoaudiovisuales.com',
  // Versión cuadrada sobre el degradado: el logo original es blanco sobre transparente y no se vería en fondo blanco.
  logo: '/media/logo-rhino-cuadrado-512.png',
  socialImage: Object.freeze({
    path: '/media/og-rhino.png',
    width: 1200,
    height: 630,
    alt: 'Rhino Audiovisuales — productora audiovisual en Lima',
  }),
});
