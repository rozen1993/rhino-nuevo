// Inicio «Ciclorama de perla» (19-12-2026). Origen: visuales-claude/2026-12-18-home-r27/src (x.js, r.js, p1.js) y el laboratorio
// visuales-claude/2026-12-19-revelados-scroll. Reglas: nada captura la rueda, el cursor no detiene nada, cada entrada ocurre una vez,
// y con «reducir movimiento» (también si cambia con la página abierta) todo queda en su estado final y quieto.
const D = document;
const raiz = D.querySelector<HTMLElement>('.cyc');
if (raiz) {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let quieto = mq.matches, pausa = false;
  const oyen: ((p: boolean) => void)[] = [];

  // ---- videos de proyectos: cargan cerca de pantalla, se detienen fuera de ella y obedecen a «Pausar animaciones» ----
  const ext = D.createElement('video').canPlayType('video/webm; codecs="vp9"') ? '.webm' : '.mp4';
  const vis = new Set<HTMLVideoElement>();
  const da = (v: HTMLVideoElement) => {
    if (quieto || pausa || D.hidden || !vis.has(v)) return;
    if (!v.src) v.src = v.dataset.v + ext;
    v.play().then(() => v.classList.add('va')).catch(() => {});
  };
  const ioV = new IntersectionObserver(es => es.forEach(({ target, intersectionRatio: r }) => {
    const v = target as HTMLVideoElement;
    if (r >= .79) { vis.add(v); da(v); } else { vis.delete(v); v.pause(); }
  }), { threshold: .8 });
  raiz.querySelectorAll<HTMLVideoElement>('video[data-v]').forEach(v => ioV.observe(v));
  const todo = () => vis.forEach(v => quieto || pausa || D.hidden ? v.pause() : da(v));
  D.addEventListener('visibilitychange', todo);

  // ---- botón «Pausar animaciones» (visible solo al llegar con el teclado, decisión del dueño) ----
  const b = raiz.querySelector<HTMLButtonElement>('.x-pausa');
  b?.addEventListener('click', () => {
    pausa = !pausa; b.setAttribute('aria-pressed', String(pausa));
    b.textContent = pausa ? 'Reanudar animaciones' : 'Pausar animaciones';
    D.documentElement.classList.toggle('x-quieta', pausa); todo(); oyen.forEach(f => f(pausa));
  });

  // ---- [data-in]: el set que se enciende y el abanico del brochure, una vez, cuando su borde cruza el 75 % de la pantalla ----
  const llega = () => raiz.querySelectorAll('[data-in]').forEach(e => e.classList.add('in'));
  if (quieto) llega();
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } }), { rootMargin: '0px 0px -25% 0px' });
    raiz.querySelectorAll('[data-in]').forEach(e => io.observe(e));
  }

  // ---- polvo de luz que sale del Fresnel y foco que sigue al cursor (solo ratón; no detiene nada) ----
  const esc = raiz.querySelector<HTMLElement>('.p-esc');
  const c = esc?.querySelector('canvas');
  if (esc && c && !quieto) {
    const luz = esc.querySelector<HTMLElement & { _x?: number; _y?: number }>('[data-luz]');
    const g = c.getContext('2d')!, chico = innerWidth < 800, col = ['176,112,46', '206,140,74', '150,96,150'];
    const o = { n: 70, ox: .46, oy: .12, dx: .18, abre: .55, largo: .8, alfa: .85, x: 62, y: 58 };
    let w = 0, h = 0, ve = false, raf = 0, px: number | null = null, py: number | null = null, t0 = 0;
    const M = Array.from({ length: chico ? o.n * .45 | 0 : o.n }, (_, i) => ({ a: Math.random(), b: Math.random(), r: .6 + Math.random() * 1.8, v: .004 + Math.random() * .012, f: Math.random() * 6.3, c: col[i % col.length], X: 0, Y: 0, o: 0 }));
    const mide = () => { const d = Math.min(devicePixelRatio, 1.5); w = esc.clientWidth; h = esc.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
    mide(); addEventListener('resize', mide);
    const zona = esc.closest('section') || esc;
    zona.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || !luz) return; const r = luz.getBoundingClientRect(); px = (ev.clientX - r.left) / r.width * 100; py = (ev.clientY - r.top) / r.height * 100; });
    zona.addEventListener('pointerleave', () => { px = null; py = null; });
    const paso = (t: number) => {
      raf = 0; if (!ve || pausa || quieto) return;
      const dt = Math.min(.05, (t - t0) / 1000 || 0); t0 = t;
      if (luz) {
        const tx = px ?? o.x + 8 * Math.sin(t / 3100), ty = py ?? o.y + 6 * Math.cos(t / 4300), k = Math.min(1, dt * 3.2);
        luz._x = (luz._x ?? o.x) + (tx - (luz._x ?? o.x)) * k; luz._y = (luz._y ?? o.y) + (ty - (luz._y ?? o.y)) * k;
        esc.style.setProperty('--lx', luz._x + '%'); esc.style.setProperty('--ly', luz._y + '%');
      }
      g.clearRect(0, 0, w, h); const sx = w * o.ox, sy = h * o.oy;
      for (const m of M) {
        m.b += m.v * dt * 4; if (m.b > 1) { m.b = 0; m.a = Math.random(); }
        const q = m.b * h * o.largo;
        m.X = sx + (m.a - .5) * q * o.abre + q * o.dx + 9 * Math.sin(t / 1700 + m.f); m.Y = sy + q;
        m.o = Math.max(0, Math.sin(m.b * Math.PI) * (.45 + .3 * Math.sin(t / 900 + m.f))) * o.alfa;
      }
      for (const m of M) { g.fillStyle = `rgba(${m.c},${m.o})`; g.beginPath(); g.arc(m.X, m.Y, m.r, 0, 6.3); g.fill(); }
      raf = requestAnimationFrame(paso);
    };
    const va = () => { if (ve && !raf && !pausa && !quieto) { t0 = performance.now(); raf = requestAnimationFrame(paso); } };
    new IntersectionObserver(([i]) => { ve = i.isIntersecting; va(); }).observe(esc); oyen.push(va);
  }

  // ---- títulos por líneas: se parten en líneas reales según el ancho, después de cargar las fuentes ----
  const cons = D.getElementById('consultation-title');
  if (cons) { cons.setAttribute('data-lineas', ''); cons.parentElement?.setAttribute('data-rev', 'lineas'); }
  const tits = [...raiz.querySelectorAll<HTMLElement>('[data-lineas]')];
  tits.forEach(t => { t.dataset.txt = t.textContent?.trim() ?? ''; });
  const parte = () => tits.forEach(t => {
    const txt = t.dataset.txt!; t.setAttribute('aria-label', txt); t.textContent = '';
    const ps = txt.split(' ').map((p, i) => { const s = D.createElement('span'); s.textContent = (i ? ' ' : '') + p; t.append(s); return s; });
    const filas: { y: number; ps: string[] }[] = [];
    ps.forEach(s => { const y = s.offsetTop; let f = filas.find(f => Math.abs(f.y - y) < 4); if (!f) filas.push(f = { y, ps: [] }); f.ps.push(s.textContent!); });
    t.textContent = '';
    filas.forEach((f, i) => { const l = D.createElement('span'); l.className = 'ln'; l.setAttribute('aria-hidden', 'true'); const s = D.createElement('span'); s.style.setProperty('--i', String(i)); s.textContent = f.ps.join('').trim(); l.append(s); t.append(l); });
  });

  // ---- entradas: [data-rev] = luz, lineas, encuadre, lente, onda ----
  const ms = [...raiz.querySelectorAll<HTMLElement>('[data-rev]')];
  const ya = (e: HTMLElement) => e.classList.add('on', 'ya');
  ms.forEach(e => e.addEventListener('focusin', () => ya(e)));
  if (!quieto) {
    ms.forEach(e => e.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('on'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px' });
    // los títulos se observan cuando ya están partidos: así siempre se ve su entrada
    const listos = () => { parte(); ms.forEach(e => io.observe(e)); };
    (D.fonts?.ready ?? Promise.resolve()).then(listos, listos);
    let an = innerWidth; addEventListener('resize', () => { if (innerWidth !== an) { an = innerWidth; parte(); } });
  }

  // la preferencia puede cambiar con la página abierta: se detiene todo y quedan las fotos y los estados finales
  mq.addEventListener('change', e => {
    quieto = e.matches;
    if (quieto) {
      raiz.querySelectorAll<HTMLVideoElement>('video[data-v]').forEach(v => { v.pause(); v.classList.remove('va'); });
      llega(); ms.forEach(ya);
    }
    todo(); oyen.forEach(f => f(pausa || quieto));
  });
}
