// Formulario de consulta de Contacto (P33, 29-11-2026; contenido aprobado el 30-11-2026).
// Con el correo configurado en Vercel (data-envio, 30-11-2026) «Enviar consulta» lo manda directo a info@ por la función
// propia /api/consulta. Sin él no envía nada a un servidor: valida en el navegador y prepara el mensaje para que la persona
// lo envíe desde su WhatsApp o su correo. Los avisos de esa preparación nunca dicen «enviado», «recibido» ni «abierto»,
// porque eso no se puede comprobar desde aquí (F6). Los botones vienen desactivados en el HTML: sin este script no se envía nada.
import { AD_NOTE, fromGoogleAd } from './anuncio';

const WA = 'https://wa.me/51965683542?text=';
const MAIL = 'info@rhinoaudiovisuales.com';
const LABELS: [string, string][] = [['servicio', 'Servicio'], ['fecha', 'Fecha'], ['lugar', 'Lugar'], ['participantes', 'Participantes'], ['referencias', 'Referencias']];
// Clave de cada consulta (06-12-2026): el servidor la usa para no mandar dos veces la misma consulta (doble clic o reintento).
const newKey = () => (crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));
const NAMES: Record<string, string> = { nombre: 'tu nombre', correo: 'un correo válido', necesidad: 'qué necesitas', participantes: 'un número de participantes válido', privacidad: 'la casilla de privacidad' };

document.querySelectorAll<HTMLFormElement>('form[data-consulta]').forEach(form => {
  const status = form.querySelector<HTMLElement>('.cf-status');
  const copy = form.querySelector<HTMLButtonElement>('.cf-copy');
  const out = form.querySelector<HTMLTextAreaElement>('.cf-out');
  const say = (text: string) => { if (status) status.textContent = text; };
  let last = '';
  // Clave de envío: se mantiene mientras no se edite el formulario, así un reintento no duplica la consulta.
  let idem = '';
  // Hora en que el formulario quedó listo: el servidor descarta los envíos hechos en menos de 3 segundos (robots).
  const ready = performance.now();
  // Un campo obligatorio con solo espacios no cuenta como completado.
  const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required]:not([type=checkbox]), textarea[required]'));
  const trimCheck = (el: HTMLInputElement | HTMLTextAreaElement) => el.setCustomValidity(el.value.length && !el.value.trim() ? 'Escribe algo más que espacios.' : '');
  fields.forEach(el => el.addEventListener('input', () => trimCheck(el)));
  // Al editar cualquier campo, el mensaje preparado deja de valer: no se puede copiar una versión anterior.
  const forget = () => { last = ''; if (copy) copy.hidden = true; if (out) { out.hidden = true; out.value = ''; } };
  // Editar también cambia la consulta: la siguiente lleva una clave nueva.
  form.addEventListener('input', event => { if (event.target !== out) { forget(); idem = ''; } });
  form.addEventListener('change', event => { if (event.target !== out) { forget(); idem = ''; } });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const pressed = (event.submitter as HTMLButtonElement | null)?.value;
    const endpoint = form.dataset.envio;
    const via = pressed === 'send' && endpoint ? 'send' : pressed === 'mail' ? 'mail' : 'wa';
    form.classList.add('cf-tried');
    forget();
    fields.forEach(trimCheck);
    const first = form.querySelector<HTMLInputElement>(':invalid');
    if (first) {
      const details = first.closest('details');
      if (details) details.open = true;
      first.focus();
      first.reportValidity();
      say(`Revisa el campo marcado: falta ${NAMES[first.name] ?? 'un dato'}.`);
      return;
    }
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    const extra = LABELS.map(([name, label]) => value(name) && `${label}: ${value(name)}`).filter(Boolean);
    last = [`Hola Rhino, soy ${value('nombre')}.`, '', value('necesidad'), ...(extra.length ? ['', ...extra] : []), '', `Correo de respuesta: ${value('correo')}`].join('\n') + (fromGoogleAd() ? '\n' + AD_NOTE.trim() : '');
    if (via === 'send' && endpoint) {
      // Envío directo a info@rhinoaudiovisuales.com por /api/consulta (correo de info@, como el PHP anterior).
      // «Se envió» solo cuando el servidor de correo lo acepta; eso no prueba que alguien lo haya leído (F6).
      const buttons = Array.from(form.querySelectorAll<HTMLButtonElement>('button[type=submit]'));
      buttons.forEach(b => { b.disabled = true; });
      say('Enviando tu consulta…');
      const correo = value('correo');
      if (!idem) idem = newKey();
      const fields = Object.fromEntries(['nombre', 'correo', 'servicio', 'necesidad', 'fecha', 'lugar', 'participantes', 'referencias'].map(name => [name, value(name)]));
      fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...fields, privacidad: data.get('privacidad') === 'on', anuncio: fromGoogleAd(), botcheck: data.get('botcheck') ? 'on' : '', idem, t: Math.round(performance.now() - ready) }),
      }).then(r => r.json()).then(result => {
        if (!result?.ok) throw new Error('rechazado');
        form.reset(); form.classList.remove('cf-tried'); last = ''; idem = '';
        say(`Listo: tu consulta se envió a Rhino. Te responderemos a ${correo}.`);
      }).catch(() => {
        if (copy) copy.hidden = false;
        say(`No se pudo enviar desde aquí. Envíala por WhatsApp con el otro botón o escribe a ${MAIL}.`);
      }).finally(() => buttons.forEach(b => { b.disabled = false; }));
      return;
    }
    if (via === 'wa') {
      window.open(WA + encodeURIComponent(last), '_blank', 'noopener');
      say('Tu mensaje está preparado para WhatsApp: revísalo y envíalo desde allí. Si no apareció, cópialo y escríbenos al 965 683 542.');
    } else {
      location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Consulta desde la web: ' + (value('servicio') || 'proyecto'))}&body=${encodeURIComponent(last)}`;
      say(`Tu mensaje está preparado para tu correo: revísalo y envíalo desde allí. Si no apareció, cópialo y escribe a ${MAIL}.`);
    }
    if (copy) copy.hidden = false;
  });
  // Los botones se activan cuando el manejador ya está instalado; sin este script el formulario no envía nada.
  form.querySelectorAll<HTMLButtonElement>('button[type=submit]').forEach(b => { b.disabled = false; });

  // Si el portapapeles no está disponible o está bloqueado, el mensaje aparece en una caja seleccionada para copiarlo a mano.
  const showText = () => { if (!out) return; out.value = last; out.hidden = false; out.focus(); out.select(); say('Selecciona el texto de la caja y cópialo para pegarlo en WhatsApp o en tu correo.'); };
  copy?.addEventListener('click', () => {
    if (!last) return;
    if (!navigator.clipboard) { showText(); return; }
    navigator.clipboard.writeText(last).then(() => say('Mensaje copiado. Pégalo en WhatsApp o en tu correo.'), showText);
  });
});
