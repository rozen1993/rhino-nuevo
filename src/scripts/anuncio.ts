// Marca de origen «anuncio de Google» de la sesión (compartida por los enlaces de WhatsApp y el formulario de Contacto).
// 30-11-2026: utm_medium=cpc por sí solo no identifica a Google (puede venir de otra red de pago): solo cuenta con utm_source=google.
// Los identificadores de clic de Google (gclid, gbraid, wbraid) bastan por sí mismos. No se envía nada a ninguna analítica.
const KEY = 'rhino-origen-anuncio';
export const AD_NOTE = ' (anuncio de Google)';

export function fromGoogleAd(): boolean {
  const params = new URLSearchParams(location.search);
  const now = params.has('gclid') || params.has('gbraid') || params.has('wbraid') ||
    (/^(cpc|ppc|paid)$/i.test(params.get('utm_medium') ?? '') && /^google/i.test(params.get('utm_source') ?? ''));
  try { if (now) sessionStorage.setItem(KEY, '1'); } catch { /* sin almacenamiento: solo esta página */ }
  try { return now || sessionStorage.getItem(KEY) === '1'; } catch { return now; }
}
