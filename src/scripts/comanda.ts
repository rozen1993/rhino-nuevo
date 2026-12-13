// «La comanda» (Catering, 13-12-2026; después Inicio y las demás páginas de servicios). Arma el mensaje de WhatsApp con lo que la persona marca y lo imprime línea por línea.
// Los datos se quedan en la página: solo viajan en el enlace de WhatsApp cuando la persona lo abre.
import { AD_NOTE, fromGoogleAd } from './anuncio';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const TEL = 'https://wa.me/51965683542?text=';

/** Pasar el cursor o llegar con el teclado al botón. En pantallas táctiles no hace nada. */
function alBoton(a: HTMLElement, ver: () => void, dejar = () => {}) {
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ver(); });
  a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') dejar(); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) ver(); });
  a.addEventListener('blur', dejar);
}
const cursor = () => { const c = document.createElement('span'); c.className = 'cm-car'; return c; };

const wa = document.querySelector<HTMLElement>('[data-burbuja]');
if (wa) {
  const tx = wa.querySelector<HTMLElement>('[data-texto]')!, msg = tx.textContent ?? '';
  let t = 0;
  const salto = Math.max(1, Math.ceil(msg.length * 26 / 1300));
  const escribe = (n: number) => {
    tx.textContent = msg.slice(0, n);
    if (n >= msg.length) return;
    tx.append(cursor());
    t = window.setTimeout(escribe, 26, n + salto);
  };
  alBoton(wa.querySelector('a')!, () => { clearTimeout(t); wa.classList.add('on'); escribe(reduce.matches ? msg.length : 0); },
    () => { clearTimeout(t); wa.classList.remove('on'); });
}

const s = document.querySelector<HTMLElement>('[data-comanda]');
if (s) {
  const $ = <T extends HTMLElement>(q: string) => s.querySelector<T>(q)!;
  const campo = (n: string) => $<HTMLInputElement>(`[name=${n}]`);
  const f = $<HTMLFormElement>('form'), a = $<HTMLAnchorElement>('a.action'), caja = $('[data-lineas]'), area = $('.cm-area'), hoja = $('.cm-hoja');
  const sr = $('#cm-mensaje'), cajaOtro = $('.cm-otro');
  const hayOtro = campo('hayotro');
  const filas = $('[data-filas]'), masOtro = $<HTMLButtonElement>('.cm-masotro'), MAX_OTROS = 6, OTRO = s.dataset.otro ?? 'Otro servicio';
  const otros = () => Array.from(filas.querySelectorAll('input'));
  const nota = fromGoogleAd() ? AD_NOTE : '';
  const vacio = caja.textContent ?? '';
  const limpio = (v: string) => v.replace(/\s+/g, ' ').trim();

  const lineas = () => {
    const tipos = Array.from(s.querySelectorAll<HTMLInputElement>('[name=tipo]:checked'), i => i.value);
    // «Otro»: entra lo que la persona escribe; si lo deja vacío, se pide como «Otro servicio» (o lo que diga data-otro)
    if (hayOtro.checked) { const escritos = otros().map(i => limpio(i.value)).filter(Boolean); tipos.push(...(escritos.length ? escritos : [OTRO])); }
    return tipos.length ? [s.dataset.inicio ?? vacio, ...tipos.map(x => '• ' + x)] : [vacio];
  };

  let t = 0, hay = [vacio];
  const linea = (txt: string, nueva = false) => { const l = document.createElement('div'); l.className = 'cm-l' + (nueva ? ' sale' : ''); l.textContent = txt; return l; };
  const entera = () => { clearTimeout(t); caja.replaceChildren(...hay.map(x => linea(x))); area.style.minHeight = ''; };
  const imprime = (desde: number) => {
    clearTimeout(t);
    if (reduce.matches) { entera(); return; }
    caja.replaceChildren(...hay.slice(0, desde).map(x => linea(x)));
    const resto = hay.slice(desde), salto = Math.max(1, Math.ceil(resto.join('').length * 22 / 1300));
    let i = 0, l: HTMLElement | null = null, n = 0;
    const paso = () => {
      if (!l) {
        if (i >= resto.length) { area.style.minHeight = ''; return; }
        l = linea('', true); caja.append(l); n = 0;
      }
      n += salto; l.textContent = resto[i].slice(0, n);
      if (n < resto[i].length) l.append(cursor()); else { l = null; i++; }
      t = window.setTimeout(paso, l ? 22 : 70);
    };
    paso();
  };

  const hacer = () => {
    const nuevo = lineas(), msg = nuevo.join('\n');
    a.href = TEL + encodeURIComponent(msg + nota);
    sr.textContent = 'Abre WhatsApp con el mensaje: ' + msg;
    let i = 0; while (i < hay.length && hay[i] === nuevo[i]) i++;
    if (i === nuevo.length && i === hay.length) return;
    area.style.minHeight = area.offsetHeight + 'px';
    hay = nuevo; imprime(i);
  };
  const verOtro = () => { cajaOtro.hidden = !hayOtro.checked; hayOtro.setAttribute('aria-expanded', String(hayOtro.checked)); };

  hayOtro.addEventListener('change', () => { verOtro(); if (hayOtro.checked) otros()[0].focus({ preventScroll: true }); });
  // «+ Añadir otro servicio»: cada clic abre un espacio más, aunque haya otro vacío (los vacíos no entran al mensaje). Las filas añadidas se quitan con la ×.
  const sumar = () => {
    if (otros().length >= MAX_OTROS) return;
    const fila = document.createElement('div'), i = otros()[0].cloneNode() as HTMLInputElement, x = document.createElement('button');
    fila.className = 'cm-fila'; x.type = 'button'; x.className = 'cm-quitar'; x.setAttribute('aria-label', 'Quitar: ' + OTRO);
    x.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14"/></svg>';
    i.removeAttribute('id'); i.value = ''; i.placeholder = OTRO; i.setAttribute('aria-label', OTRO);
    x.addEventListener('click', () => { fila.remove(); masOtro.hidden = false; hacer(); otros().at(-1)!.focus({ preventScroll: true }); });
    fila.append(i, x); filas.append(fila); i.focus();
    masOtro.hidden = otros().length >= MAX_OTROS;
  };
  masOtro.addEventListener('click', sumar);
  filas.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (limpio((e.target as HTMLInputElement).value)) sumar(); } });
  f.addEventListener('submit', e => e.preventDefault());
  if (s.classList.contains('cm-suelta')) {
    const desde = (e: PointerEvent) => { const r = a.getBoundingClientRect(); a.style.setProperty('--fx', (e.clientX - r.left) / r.width * 100 + '%'); a.style.setProperty('--fy', (e.clientY - r.top) / r.height * 100 + '%'); };
    a.addEventListener('pointerenter', desde); a.addEventListener('pointerleave', desde);
  }
  f.addEventListener('input', hacer);
  alBoton(a, () => { entera(); area.style.minHeight = area.offsetHeight + 'px'; imprime(0); });
  a.addEventListener('click', () => { if (reduce.matches) return; hoja.classList.remove('corta'); void hoja.offsetWidth; hoja.classList.add('corta'); });

  // El navegador puede conservar lo marcado al recargar o volver atrás
  const poner = () => { verOtro(); hacer(); };
  poner(); addEventListener('pageshow', poner);
}
