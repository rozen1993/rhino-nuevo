// Bloques de Fotos corporativas (P22) y Desarrollo web (P24), 29-11-2026.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// «Un criterio común»: alterna los cuatro retratos entre «sin criterio» y «con criterio» (la serie es el estado sin JavaScript).
document.querySelectorAll<HTMLElement>('[data-encuadre]').forEach(fig => {
  const buttons = Array.from(fig.querySelectorAll<HTMLButtonElement>('[data-ve]'));
  buttons.forEach(b => b.addEventListener('click', () => {
    fig.classList.toggle('mix', b.dataset.ve === 'mix');
    buttons.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  }));
});

// Muestras web: elegir una web cambia la captura del navegador y del teléfono; el recorrido se reproduce mientras el bloque
// está a la vista y se puede pausar. Con «reducir movimiento» empieza pausado.
document.querySelectorAll<HTMLElement>('[data-webs]').forEach(box => {
  const options = Array.from(box.querySelectorAll<HTMLButtonElement>('.wb-opt'));
  const play = box.querySelector<HTMLButtonElement>('[data-webs-play]');
  let userPaused = reduce.matches, visible = false;
  const sync = () => {
    const running = visible && !userPaused;
    box.classList.toggle('run', running);
    if (play) { play.setAttribute('aria-pressed', String(userPaused)); play.textContent = userPaused ? 'Recorrer la web' : 'Pausar el recorrido'; }
  };
  options.forEach(o => o.addEventListener('click', () => {
    const m = o.dataset.m;
    options.forEach(x => x.setAttribute('aria-pressed', String(x === o)));
    box.querySelectorAll<HTMLElement>('[data-m]').forEach(el => {
      if (el.classList.contains('wb-opt')) return;
      const on = el.dataset.m === m;
      el.classList.toggle('on', on);
      if (el.tagName === 'A') (el as HTMLAnchorElement).hidden = !on;
      if (el.classList.contains('wb-shot') && el.closest('.wb-browser')) el.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    // Reinicia el recorrido desde arriba con la web nueva.
    box.classList.remove('run'); void box.offsetWidth; sync();
  }));
  play?.addEventListener('click', () => { userPaused = !userPaused; sync(); });
  reduce.addEventListener('change', e => { if (e.matches) { userPaused = true; sync(); } });
  new IntersectionObserver(entries => entries.forEach(e => { visible = e.isIntersecting; sync(); }), { threshold: .35 }).observe(box);
  sync();
});
