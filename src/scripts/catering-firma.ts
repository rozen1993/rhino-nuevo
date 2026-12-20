// @ts-nocheck — Coreografías de la ronda 29 tal como se aprobaron en el laboratorio (JS sin tipos, generado por portar.py).
// «La firma Rhino» de Catering (P07), elegida por el dueño el 19-12-2026. Ninguna sección captura la rueda ni bloquea el scroll;
// sin JavaScript o con movimiento reducido todo queda en su estado final (el CSS solo esconde con .armed y anima con .go).
import { AD_NOTE, fromGoogleAd } from './anuncio';

const RH: any = {};
{
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  RH.mq = mq;
  RH.reduced = () => mq.matches;
  RH.inview = (el, cb, opts = {}) => { const io = new IntersectionObserver(es => es.forEach(e => { cb(e.isIntersecting, e); if (e.isIntersecting && opts.once) io.unobserve(el); }), { threshold: opts.threshold ?? .35 }); io.observe(el); return io; };
  RH.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  RH.lerp = (a, b, t) => a + (b - a) * t;
  RH.fine = matchMedia('(hover: hover) and (pointer: fine)');
  RH.ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  RH.seg = (p, a, b) => RH.clamp((p - a) / (b - a), 0, 1);
  RH.narrow = () => innerWidth < 760;
  /* WhatsApp con el mensaje armado; la marca «(anuncio de Google)» se añade igual que en el resto de la web */
  const nota = fromGoogleAd() ? AD_NOTE : '';
  RH.WA_BASE = 'Hola, Rhino. Quiero cotizar catering para mi empresa.';
  RH.wa = txt => 'https://wa.me/51965683542?text=' + encodeURIComponent((txt || RH.WA_BASE) + nota);
  RH.waMsg = (items, extra = []) => items.length || extra.length
    ? ['Hola, Rhino. Quiero cotizar para mi empresa:', ...items.map(x => '• ' + x), ...extra].join('\n') : RH.WA_BASE;
  /* Escena que se arma al entrar (una vez). _stg controla la aparición y _run la coreografía. */
  RH.stage = (sec, o = {}) => {
    sec._run = 0; sec._stg = 0;
    const play = () => {
      const my = ++sec._stg, run = ++sec._run; cancelAnimationFrame(sec._raf);
      sec.classList.remove('go', 'armed'); void sec.offsetWidth;
      if (RH.reduced()) { o.final?.(); return; }
      sec.classList.add('armed'); o.reset?.(); void sec.offsetWidth;
      sec._raf = requestAnimationFrame(() => { sec._raf = requestAnimationFrame(() => { if (my !== sec._stg) return; sec.classList.add('go'); if (run === sec._run) o.play?.(); }); });
    };
    if (!RH.reduced()) { sec.classList.add('armed'); o.reset?.(); } else o.final?.();
    let done = false;
    const thr = o.threshold ?? .3;
    RH.inview(o.target || sec, (v, e) => { if (v && !done && (e.intersectionRatio >= thr * .95 || e.intersectionRect.height >= innerHeight * .5)) { done = true; play(); } }, { threshold: [0, thr * .5, thr, .6, 1] });
    sec.addEventListener('replay', () => { done = true; play(); });
    mq.addEventListener('change', () => { if (RH.reduced()) { sec._stg++; sec._run++; cancelAnimationFrame(sec._raf); sec.classList.remove('armed', 'go'); o.final?.(); } });
    return play;
  };
  RH.tween = (ms, fn, ease = RH.ease) => new Promise(res => { const t0 = performance.now();
    const f = now => { const t = Math.min(1, (now - t0) / ms); fn(ease(t), t); t < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  RH.out = t => 1 - Math.pow(1 - t, 3);
  RH.inc = t => t * t * t;
  RH.back = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  RH.wait = ms => new Promise(r => setTimeout(r, ms));
  /* Partir un texto en palabras con máscara (solo con JS; el HTML ya trae el texto completo) */
  RH.split = (el, d = 0) => {
    if (el.dataset.split) return el; el.dataset.split = 1; el.classList.add('split'); if (d) el.style.setProperty('--d', d + 's');
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/); const frag = document.createDocumentFragment();
        parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) { frag.append(p); return; }
          const w = document.createElement('span'); w.className = 'w'; const inner = document.createElement('i'); inner.textContent = p; inner.style.setProperty('--i', i++); w.append(inner); frag.append(w); });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('bar')) walk(n);
    });
    walk(el); return el;
  };
  /* Icono de WhatsApp en los botones que no lo traen escrito */
  document.querySelectorAll('.cf .waBtn:not(:has(svg))').forEach(a => a.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.6.3 0 .2 0 .8-.2 1.4Z"/></svg>'));
  /* Sin JavaScript, los href ya llevan el mensaje inicial; con la marca de anuncio, se reescriben aquí */
  if (nota) document.querySelectorAll('.cf a[href*="wa.me/"]').forEach(a => { const u = new URL(a.href); const t = u.searchParams.get('text') ?? ''; if (!t.endsWith(nota)) a.href = RH.wa(t); });
}

/* ---- s02 ---- */

{
  const sec = document.querySelector('[data-s02]');
  RH.split(sec.querySelector('.s02-h'), .45);
  RH.stage(sec, { threshold: .35 });
}

/* ---- s05 ---- */

{
  const sec = document.querySelector('[data-s05]');
  sec.querySelectorAll('[data-wa]').forEach(a => a.href = RH.wa(RH.waMsg([a.dataset.wa])));
  RH.split(sec.querySelector('.s05-h'), .3);
  RH.stage(sec, { threshold: .35 });
}

/* ---- s06 ---- */

{
  const sec = document.querySelector('[data-s06]');
  (sec.querySelector('[data-wa]') || {}).href = RH.wa(RH.waMsg(['Coffee break']));
  RH.split(sec.querySelector('.s06-h'), .3);
  RH.stage(sec, { threshold: .35 });
}

/* ---- s08a ---- */

{
  const sec = document.querySelector('[data-s08a]');
  RH.split(sec.querySelector('.s08a-h'), .04);
  RH.stage(sec, { threshold: .24 });
}

/* ---- s07 ---- */

{
  const sec = document.querySelector('[data-s07]');
  (sec.querySelector('[data-wa]') || {}).href = RH.wa(RH.waMsg(['Almuerzo']));
  RH.split(sec.querySelector('.s07-h'), .6);
  RH.stage(sec, { threshold: .3 });
}

/* ---- s11 ---- */

{
  const sec = document.querySelector('[data-s11]'), grid = sec.querySelector('.s11-grid'), hl = sec.querySelector('.s11-hl'), fig = sec.querySelector('.s11-fig');
  const path = sec.querySelector('.s11-link path'), dot = sec.querySelector('.s11-link circle'), g = sec.querySelector('#s11g');
  /* Hueco entre el brote y la comida, en fracciones de la foto (1024 × 1536) */
  const GAP = [.515, .555];
  const word = sec.querySelector('.s11-a'), Z = 1.06, OX = .52, OY = .60;
  /* El trazo nace en el hueco entre el brote y el plato y viaja hasta «antes» */
  const geom = () => { if (RH.narrow()) return;
    const G = grid.getBoundingClientRect(), F = fig.getBoundingClientRect(), r = word.getBoundingClientRect();
    /* object-fit: cover con object-position 50% 42%, y la escala final de la cámara alrededor de 52% 60% */
    const k = Math.max(F.width / 1024, F.height / 1536), iw = 1024 * k, ih = 1536 * k, ox = (F.width - iw) * .5, oy = (F.height - ih) * .42;
    const px = ox + GAP[0] * iw, py = oy + GAP[1] * ih, cx = OX * F.width, cy = OY * F.height;
    const x1 = F.left - G.left + cx + (px - cx) * Z, y1 = F.top - G.top + cy + (py - cy) * Z;
    const x2 = r.right - G.left + 12, y2 = r.top - G.top + r.height * .62;
    const mx = x1 + (x2 - x1) * .5;
    path.setAttribute('d', `M ${x1 - 14} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`);
    dot.setAttribute('cx', x1); dot.setAttribute('cy', y1); g.setAttribute('x1', x1); g.setAttribute('x2', x2); path.ownerSVGElement.classList.add('ok'); };
  geom(); addEventListener('resize', geom); document.fonts?.ready.then(geom);
  RH.split(sec.querySelector('.s11-h'), .2); geom();
  RH.stage(sec, { threshold: .4 });
}

/* ---- s14 ---- */

{
  const sec = document.querySelector('[data-s14]'), fig = sec.querySelector('.s14-fig'), A = sec.querySelector('.s14-a'), B = sec.querySelector('.s14-b');
  const br = sec.querySelector('.s14-br'), lab = sec.querySelector('.s14-lab'), L = [...sec.querySelectorAll('.s14-l')];
  /* Encuadres de foco en fracciones de la foto (1536 × 864): mesa del café y cámara */
  const NEAR = [.01, .5, .52, .97], FAR = [.73, .14, .95, .82];
  const box = f => { const W = fig.clientWidth, H = fig.clientHeight, k = Math.max(W / 1536, H / 864), iw = 1536 * k, ih = 864 * k;
    const px = RH.narrow() ? .62 : .5, ox = (W - iw) * px, oy = (H - ih) * .4;
    const x1 = Math.max(8, ox + f[0] * iw), y1 = Math.max(8, oy + f[1] * ih), x2 = Math.min(W - 8, ox + f[2] * iw), y2 = Math.min(H - 8, oy + f[3] * ih);
    return { left: x1 + 'px', top: y1 + 'px', width: x2 - x1 + 'px', height: y2 - y1 + 'px' }; };
  const anims = []; const stop = () => anims.splice(0).forEach(a => a.cancel());
  const go = (el, kf, o) => { const a = el.animate(kf, { fill: 'forwards', ...o }); anims.push(a); return a; };
  const say = t => { lab.textContent = t; };
  const reset = () => { stop(); say('Foco · catering'); L.forEach(l => l.classList.remove('hot')); Object.assign(br.style, box(NEAR)); };
  const final = () => { stop(); say('El mismo evento'); L.forEach(l => l.classList.remove('hot')); };
  /* Ritmo: el café ya está enfocado; a los 0,4 s el foco viaja 1,2 s hasta la cámara, y en 0,6 s todo queda nítido. Un solo acento en el enlace de cobertura */
  const play = async () => {
    const my = sec._run, ease = 'cubic-bezier(.65,0,.35,1)';
    Object.assign(br.style, box(NEAR));
    go(br, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 60, easing: 'cubic-bezier(.16,1,.3,1)' });
    await RH.wait(400); if (my !== sec._run) return;
    say('Foco · cámara');
    go(A, [{ opacity: 1 }, { opacity: 0 }], { duration: 1200, easing: ease });
    go(B, [{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: ease });
    const n = box(NEAR), f = box(FAR);
    go(br, [{ left: n.left, top: n.top, width: n.width, height: n.height, opacity: 1 }, { left: f.left, top: f.top, width: f.width, height: f.height, opacity: 1 }], { duration: 1200, easing: ease });
    await RH.wait(800); if (my !== sec._run) return; L[1].classList.add('hot');
    await RH.wait(700); if (my !== sec._run) return;
    go(B, [{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: ease });
    go(br, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: ease });
    say('El mismo evento');
    await RH.wait(900); if (my === sec._run) L[1].classList.remove('hot');
  };
  RH.split(sec.querySelector('.s14-h'), .05);
  /* Si cambia el tamaño a mitad, la coreografía se corta y queda el plano final; si no, el marco se recoloca */
  let lastW = 0;
  new ResizeObserver(() => { const w = fig.clientWidth; if (lastW && w !== lastW && anims.some(x => x.playState === 'running')) { sec._run++; final(); } lastW = w; Object.assign(br.style, box(NEAR)); }).observe(fig);
  RH.stage(sec, { threshold: .4, reset, play, final });
}

/* ---- s16 ---- */
{
  const sec = document.querySelector('[data-s16]');
  const checks = [...sec.querySelectorAll('input[type=checkbox]')], thumbs = [...sec.querySelectorAll('.s16-tray i')];
  const thumb = c => thumbs.find(t => t.dataset.k === c.value);
  const sync = () => checks.forEach(c => thumb(c)?.classList.toggle('on', c.checked));
  sec.querySelector('fieldset').disabled = false;
  sec.querySelector('#s16-o').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); }
  });
  const flights = {};
  const cancel = k => { if (flights[k]) { flights[k].an.cancel(); flights[k].f.remove(); flights[k].th.classList.remove('wait'); delete flights[k]; } };
  const fly = (tile, th, back = false) => {
    const k = th.dataset.k; cancel(k); if (RH.reduced()) return;
    const img = tile.querySelector('img').getBoundingClientRect(); th.classList.add('wait'); const tr = th.getBoundingClientRect();
    if (back) th.classList.remove('wait');
    const [from, to] = back ? [tr, img] : [img, tr];
    if (!from.width || !to.width) { th.classList.remove('wait'); return; }
    const f = document.createElement('i'); f.className = 's16-fly'; f.style.backgroundImage = th.style.backgroundImage;
    Object.assign(f.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' }); sec.closest('[data-catering-firma]').append(f);
    const sx = to.width / from.width, sy = to.height / from.height;
    const an = f.animate([{ transform: 'none', borderRadius: back ? '10px' : '0px', opacity: 1 },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${sx}, ${sy})`, borderRadius: back ? '0px' : `${10 / sx}px / ${10 / sy}px`, opacity: back ? 0 : 1 }],
      { duration: back ? 280 : 520, easing: back ? 'cubic-bezier(.7,0,.2,1)' : 'cubic-bezier(.16,1,.3,1)' });
    flights[k] = { an, f, th };
    an.onfinish = () => { f.remove(); th.classList.remove('wait'); delete flights[k]; };
  };
  checks.forEach(c => c.addEventListener('change', () => {
    const th = thumb(c), tile = c.closest('.s16-t');
    if (!th) return;
    if (c.checked) th.classList.add('on');
    if (tile) fly(tile, th, !c.checked);
    sync();
  }));
  const cancelAll = () => Object.keys(flights).forEach(cancel);
  sec.addEventListener('replay', cancelAll);
  addEventListener('resize', cancelAll);
  RH.mq.addEventListener('change', cancelAll);
  sync(); addEventListener('pageshow', sync);
  RH.split(sec.querySelector('.s16-h'), .1);
  RH.stage(sec, { threshold: .3 });
}
