// Streaming y podcast (P06), opción B de la ronda 20 (08-12-2026), con Streaming pulido según la C de la ronda 21 y la C de la ronda 22 (09-12-2026). Mismos tiempos, curvas y fórmulas que el laboratorio
// (visuales-claude/2026-12-08-streaming-10-25/comun/pagina.js). Ninguna pieza bloquea la rueda ni el desplazamiento.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Animación 25 · Cable que se dibuja: al bajar, el trazo une las estaciones [data-st]; cada una se enciende cuando la señal llega
// a su borde. Avance p = (alto de ventana × 0,85 − borde superior de la fila) / (alto de la fila + 20 % de la ventana).
// Ronda 22 (C «Tally y cable», 09-12-2026): ruta prevista punteada, conectores justo fuera del borde de cada estación que se
// encienden al pasar la señal y un halo que acompaña al punto. Sin la funda oscura del laboratorio (pedido del dueño).
// Con «reducir movimiento», cable completo y todo encendido.
document.querySelectorAll<HTMLElement>('[data-cable]').forEach((row, n) => {
  const MOB = 800, O = 8, W = 3, st = Array.from(row.querySelectorAll<HTMLElement>(':scope > [data-st]'));
  const id = 'sn-grad-' + n;
  row.insertAdjacentHTML('afterbegin', `<svg class="sn-svg" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fe802d"/><stop offset=".5" stop-color="#fe0840"/><stop offset="1" stop-color="#ac0bd9"/></linearGradient><mask id="${id}-m" maskUnits="userSpaceOnUse"><path class="sn-mk" fill="none" stroke="#fff" stroke-width="10"/></mask></defs><path class="sn-bg" fill="none" stroke-width="3" stroke-linecap="round"/><path class="sn-ln" fill="none" stroke="url(#${id})" stroke-width="${W}" stroke-linecap="round"/><path class="sn-flow" fill="none" stroke-width="2" stroke-linecap="round" mask="url(#${id}-m)"/><g class="sn-ports"></g><circle class="sn-halo" r="14"/><circle class="sn-dot" r="6"/></svg>`);
  const svg = row.firstElementChild as SVGSVGElement;
  const bg = svg.querySelector<SVGPathElement>('.sn-bg')!, ln = svg.querySelector<SVGPathElement>('.sn-ln')!, fl = svg.querySelector<SVGPathElement>('.sn-flow')!;
  const mk = svg.querySelector<SVGPathElement>('.sn-mk')!, dot = svg.querySelector<SVGCircleElement>('.sn-dot')!, halo = svg.querySelector<SVGCircleElement>('.sn-halo')!;
  const gr = svg.querySelector('linearGradient')!, pg = svg.querySelector<SVGGElement>('.sn-ports')!;
  let L = 0, marks: number[] = [], pts: { el: SVGCircleElement; at: number }[] = [];
  const box = (el: HTMLElement, R: DOMRect) => {
    const b = el.getBoundingClientRect(), a = (el.querySelector('[data-anchor]') ?? el.querySelector('img') ?? el).getBoundingClientRect();
    return { l: b.left - R.left, r: b.right - R.left, t: b.top - R.top, b: b.bottom - R.top, cx: a.left - R.left + a.width / 2, cy: a.top - R.top + a.height / 2 };
  };
  const update = () => {
    if (!L) return;
    const R = row.getBoundingClientRect(), vh = innerHeight, p = reduce.matches ? 1 : clamp((vh * .85 - R.top) / (R.height + vh * .2), 0, 1);
    ln.style.strokeDashoffset = String(L * (1 - p));
    const pt = ln.getPointAtLength(L * p), show = p > 0 && p < 1 ? '1' : '0';
    for (const c of [dot, halo]) { c.setAttribute('cx', String(pt.x)); c.setAttribute('cy', String(pt.y)); c.style.opacity = show; }
    st.forEach((c, i) => c.classList.toggle('on', p >= marks[i] - .001));
    // Pulsos: cada tramo los tiene en cuanto la señal llega a su estación de destino (máscara hasta la última estación alcanzada).
    const reached = p >= .999 ? 1 : Math.max(...marks.filter(m => p >= m - .001));
    mk.style.strokeDashoffset = String(L * (1 - reached));
    pts.forEach(o => o.el.classList.toggle('lit', p * L >= o.at - .5));
    row.classList.toggle('full', p >= .999);
  };
  const build = () => {
    const R = row.getBoundingClientRect(), mob = innerWidth <= MOB, P = st.map(e => box(e, R)), ends = [0];
    const pp: { x: number; y: number; at: number }[] = [];
    let d = `M ${P[0].cx} ${P[0].cy}`;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i];
      let x1: number, y1: number, x2: number, y2: number, c: string, h = false;
      if (!mob && b.t < a.b - 4) {
        h = true; x1 = a.r; y1 = a.cy; x2 = b.l; y2 = b.cy; const m = (x2 - x1) / 2;
        c = ` C ${x1 + m * 1.6} ${y1}, ${x2 - m * 1.6} ${y2}, ${x2} ${y2}`;
      } else {
        x1 = a.cx; y1 = a.b; x2 = b.cx; y2 = b.t;
        c = ` C ${x1} ${y1 + 50}, ${x2} ${y2 - 50}, ${x2} ${y2}`;
      }
      // Conectores a O px del borde, para que se vean enteros y no bajo la estación
      d += ` L ${x1} ${y1}`; ln.setAttribute('d', d); pp.push({ x: x1 + (h ? O : 0), y: y1 + (h ? 0 : O), at: ln.getTotalLength() + O });
      d += c; ln.setAttribute('d', d); ends.push(ln.getTotalLength()); // la señal llega al borde de la estación
      pp.push({ x: x2 - (h ? O : 0), y: y2 - (h ? 0 : O), at: ends[ends.length - 1] - O });
      d += ` L ${b.cx} ${b.cy}`;
    }
    bg.setAttribute('d', d); fl.setAttribute('d', d); mk.setAttribute('d', d); ln.setAttribute('d', d); L = ln.getTotalLength(); ln.style.strokeDasharray = String(L); mk.style.strokeDasharray = String(L);
    gr.setAttribute('x1', '0'); gr.setAttribute('y1', '0'); gr.setAttribute('x2', String(R.width)); gr.setAttribute('y2', String(R.height));
    marks = ends.map(e => e / L);
    pg.textContent = '';
    pts = pp.map(o => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('class', 'sn-port'); c.setAttribute('cx', String(o.x)); c.setAttribute('cy', String(o.y)); c.setAttribute('r', '5');
      pg.append(c); return { el: c, at: o.at };
    });
    row.classList.add('sn-ready'); update();
  };
  new ResizeObserver(build).observe(row);
  addEventListener('scroll', update, { passive: true });
  reduce.addEventListener('change', update);
});

// Animación 10 · Visor que salta de foto en foto: un solo visor viaja entre las fotos con un arco (FLIP, 650 ms) y se ajusta
// al nuevo encuadre. Corta solo cada «data-visor» ms mientras se ve, hasta que la persona toca, enfoca o pasa el cursor.
document.querySelectorAll<HTMLElement>('[data-visor]').forEach(g => {
  const vf = g.querySelector<HTMLElement>('.pg-vf')!, tc = vf.querySelector<HTMLElement>('.tc')!;
  const bs = Array.from(g.querySelectorAll<HTMLButtonElement>(':scope > button'));
  const auto = Number(g.dataset.visor) || 0;
  type Box = { x: number; y: number; w: number; h: number };
  let cur = bs.find(b => b.classList.contains('on')) ?? bs[0], anim: Animation | null = null, from: Box | null = null;
  let touched = false, autoT = 0, vis = false;
  const rect = (el: HTMLElement): Box => { const a = el.getBoundingClientRect(), b = g.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
  function place(el: HTMLElement, instant = false) {
    const r = rect(el);
    vf.style.width = r.w + 'px'; vf.style.height = r.h + 'px'; vf.classList.toggle('narrow', r.w < 290);
    const to = `translate(${r.x}px, ${r.y}px)`;
    if (instant || reduce.matches || !from) { anim?.cancel(); vf.style.transform = to; from = r; return; }
    const f = from; from = r; anim?.cancel(); vf.style.transform = to;
    anim = vf.animate([
      { transform: `translate(${f.x}px, ${f.y}px) scale(${f.w / r.w}, ${f.h / r.h})` },
      { offset: .55, transform: `translate(${(f.x + r.x) / 2}px, ${(f.y + r.y) / 2 - 18}px) scale(${(f.w / r.w + 1) / 2 * .92}, ${(f.h / r.h + 1) / 2 * .92})` },
      { transform: `${to} scale(1)` }
    ], { duration: 650, easing: 'cubic-bezier(.2,.7,.1,1)' });
  }
  function pick(b: HTMLButtonElement) {
    if (b === cur) return;
    cur = b;
    bs.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    place(b);
  }
  const stopAuto = () => { touched = true; clearInterval(autoT); autoT = 0; };
  bs.forEach(b => {
    b.addEventListener('click', () => { stopAuto(); pick(b); });
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { stopAuto(); pick(b); } });
    b.addEventListener('focus', () => { stopAuto(); pick(b); });
  });
  new ResizeObserver(() => place(cur, true)).observe(g);
  place(cur, true);
  // Código de tiempo (25 fotogramas por segundo) y cortes automáticos solo mientras la pieza se ve.
  let fr = 0, tci = 0;
  const tick = () => { fr++; const s = Math.floor(fr / 25); tc.textContent = `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(fr % 25).padStart(2, '0')}`; };
  const runAuto = () => {
    clearInterval(autoT); autoT = 0;
    if (vis && auto && !touched && !reduce.matches) autoT = window.setInterval(() => pick(bs[(bs.indexOf(cur) + 1) % bs.length]), auto);
  };
  new IntersectionObserver(es => es.forEach(e => {
    vis = e.isIntersecting; clearInterval(tci); tci = vis ? window.setInterval(tick, 40) : 0; runAuto();
  }), { threshold: .25 }).observe(g);
  reduce.addEventListener('change', runAuto);
});
