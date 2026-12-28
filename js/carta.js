/* El sobre: llega, se voltea, se abre y la carta sale de adentro.
   Usa Framer Motion (variable global Motion) y canvas-confetti. */
(() => {
  const { animate, stagger, press } = Motion;
  const $ = (s) => document.querySelector(s);

  const raiz = document.documentElement;
  const zona = $('.sobre-zona');
  const sobre = $('.sobre');
  const giro = $('.sobre-giro');
  const solapa = $('.solapa');
  const hoja = $('.hoja');
  const pista = $('.pista');
  const carta = $('.carta');
  const interior = $('.carta-interior');

  const SUAVE = [0.16, 1, 0.3, 1];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  let ocupado = false;
  let invitacion;

  /* ---------- Corazones de papel ---------- */
  let formaCorazon;
  function prepararCorazones() {
    if (formaCorazon || calma.matches || typeof confetti !== 'function') return;
    try {
      formaCorazon = confetti.shapeFromPath({
        path: 'M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z',
      });
    } catch { /* navegador viejo: se queda sin corazones y ya */ }
  }
  window.lanzarCorazones = (origen, cantidad = 70) => {
    prepararCorazones();
    if (!formaCorazon || calma.matches) return;
    confetti({
      particleCount: cantidad, spread: 95, startVelocity: 38, gravity: 0.75, ticks: 220,
      scalar: 1.7, origin: origen, shapes: [formaCorazon],
      colors: ['#ed4a78', '#fddb72', '#ffffff', '#a51644'],
      disableForReducedMotion: true,
    });
  };

  /* ---------- Cada palabra en su propio <span> ---------- */
  document.querySelectorAll('.carta-texto p').forEach((parrafo) => {
    [...parrafo.childNodes].forEach((nodo) => {
      if (nodo.nodeType !== Node.TEXT_NODE) return nodo.classList.add('palabra');
      const trozos = nodo.textContent.split(/(\s+)/).filter(Boolean).map((t) => {
        if (/^\s+$/.test(t)) return ' ';
        const span = document.createElement('span');
        span.className = 'palabra';
        span.textContent = t;
        return span;
      });
      nodo.replaceWith(...trozos);
    });
  });

  /* ---------- Sobre cerrado ---------- */
  function cerrar() {
    raiz.classList.remove('abriendo', 'abierta');
    solapa.classList.remove('por-dentro');
    animate(giro, { rotateY: 0, scale: 1, transformPerspective: 1400 }, { duration: 0 });
    animate(solapa, { rotateX: 0, transformPerspective: 1100 }, { duration: 0 });
    animate(hoja, { y: '0%', opacity: 1 }, { duration: 0 });
    animate(sobre, { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }, { duration: 0 });
    animate(pista, { opacity: 1, y: 0 }, { duration: 0 });
  }

  async function llegar() {
    if (calma.matches) return;
    animate(pista, { opacity: [0, 1], y: [12, 0] }, { delay: 1.25, duration: 0.5, ease: SUAVE });
    // El matasellos golpea el papel cuando el sobre ya aterrizó
    animate('.matasellos', { opacity: [0, 0.82], scale: [1.7, 1] }, { delay: 0.85, duration: 0.28, ease: [0.5, 0, 0.9, 0.6] });
    await animate(sobre, { y: ['70vh', '0vh'], rotate: [16, 0] }, { type: 'spring', duration: 1, bounce: 0.22 });
    if (ocupado || raiz.classList.contains('abierta')) return;
    // Tres saluditos y se queda quieto
    invitacion = animate(sobre, { rotate: [0, 2.2, -2.2, 1.4, 0] }, { delay: 2, duration: 0.6, repeat: 2, repeatDelay: 3.5 });
  }

  /* ---------- Carta visible ---------- */
  function mostrar() {
    raiz.classList.remove('abriendo');
    raiz.classList.add('abierta');
    ocupado = false;
  }

  function escribir() {
    const retraso = 0.15;
    const palabras = document.querySelectorAll('.carta-texto .palabra');
    animate('.carta-franja, .carta h2', { opacity: [0, 1] }, { duration: 0.35 });
    animate('.carta-kitty', { scale: [0, 1], rotate: [-40, 0] }, { type: 'spring', duration: 0.8, bounce: 0.35 });
    animate(palabras, { opacity: [0, 1], transform: ['translateY(9px)', 'translateY(0px)'] },
      { delay: stagger(0.032, { startDelay: retraso }), duration: 0.4, ease: SUAVE });
    // El resaltador pasa por TE AMO cuando la carta termina de escribirse
    const fin = retraso + palabras.length * 0.032;
    animate('.te-amo', { backgroundSize: ['0% 72%', '100% 72%'] }, { delay: fin, duration: 0.55, ease: [0.65, 0, 0.35, 1] });
    animate('.carta .boton', { opacity: [0, 1], y: [14, 0] }, { delay: fin, duration: 0.5, ease: SUAVE });
  }

  async function abrir() {
    if (ocupado || raiz.classList.contains('abierta')) return;
    ocupado = true;
    invitacion?.stop();

    if (calma.matches) {
      await animate(zona, { opacity: 0 }, { duration: 0.2 });
      mostrar();
      zona.style.opacity = '';
      document.dispatchEvent(new Event('carta:abierta'));
      carta.focus({ preventScroll: true });
      animate(carta, { opacity: [0, 1] }, { duration: 0.35 });
      return;
    }

    // 1. Se voltea
    animate(pista, { opacity: 0, y: 10 }, { duration: 0.2 });
    animate(sobre, { rotate: 3, y: 0 }, { duration: 0.7, ease: SUAVE }); // queda derecho: compensa los -3deg del CSS
    await animate(giro, { rotateY: 180, scale: [1, 1.07, 1] }, { duration: 0.75, ease: [0.45, 0, 0.2, 1] });

    // 2. La solapa sube; a mitad de camino se ve el forro.
    //    Mientras tanto el sobre baja lo justo para que la hoja no se salga por arriba
    const SALE = 0.48;
    const antes = hoja.getBoundingClientRect();
    const bajar = Math.max(0, 24 - (antes.top - antes.height * SALE));
    animate(sobre, { y: bajar }, { duration: 0.6, ease: [0.45, 0, 0.2, 1] });
    await animate(solapa, { rotateX: 90 }, { duration: 0.24, ease: [0.5, 0, 1, 0.7] });
    solapa.classList.add('por-dentro');
    animate(solapa, { rotateX: 180 }, { duration: 0.32, ease: [0, 0.4, 0.3, 1] });

    // 3. Asoma la hoja y saltan los corazones
    const r = sobre.getBoundingClientRect();
    window.lanzarCorazones({ x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height * 0.2) / innerHeight });
    await animate(hoja, { y: `${-SALE * 100}%` }, { duration: 0.55, ease: SUAVE });

    // 4. La hoja se convierte en la carta: arranca con su mismo tamaño y posición
    raiz.classList.add('abriendo');
    const h = hoja.getBoundingClientRect();
    const c = carta.getBoundingClientRect();
    animate(interior, { opacity: 0 }, { duration: 0 });
    animate(hoja, { opacity: 0 }, { duration: 0 });
    animate(sobre, { y: '75vh', rotate: -8, opacity: [1, 1, 0] }, { duration: 0.6, ease: [0.5, 0, 0.8, 0.4] });
    const dx = h.left + h.width / 2 - c.left - c.width / 2;
    const dy = h.top + h.height / 2 - c.top - c.height / 2;
    const crecer = animate(carta, {
      transform: [
        `translate(${dx}px, ${dy}px) scale(${h.width / c.width}, ${h.height / c.height})`,
        'translate(0px, 0px) scale(1, 1)',
      ],
    }, { duration: 0.75, ease: SUAVE });

    // 5. Se escribe, sin esperar el último pelito del movimiento anterior
    await esperar(480);
    animate(interior, { opacity: 1 }, { duration: 0 });
    escribir();
    await crecer;
    mostrar();
    document.dispatchEvent(new Event('carta:abierta'));
    carta.focus({ preventScroll: true });
  }

  sobre.addEventListener('click', abrir);

  document.querySelector('#releer').addEventListener('click', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    cerrar();
    document.dispatchEvent(new Event('carta:cerrada'));
    sobre.focus({ preventScroll: true });
    llegar();
  });

  // Se baja a las fotos sin dejar "#fotos" en la dirección: al recargar vuelve a estar el sobre
  $('.carta .boton').addEventListener('click', (e) => {
    e.preventDefault();
    $('#fotos').scrollIntoView();
    $('#titulo-fotos').focus({ preventScroll: true });
  });

  // Los botones ceden un poquito al presionarlos
  press('.boton, .visor-boton', (el) => {
    if (calma.matches) return;
    animate(el, { scale: 0.94 }, { duration: 0.12 });
    return () => animate(el, { scale: 1 }, { type: 'spring', duration: 0.45, bounce: 0.45 });
  });

  /* ---------- Inicio ---------- */
  // Con el sobre ya quieto se adelanta lo pesado, para que al abrirlo todo fluya
  addEventListener('load', () => setTimeout(() => {
    prepararCorazones();
    document.fonts?.load('600 1rem "Klee One"', 'Amor');
    document.querySelectorAll('.carta img, .album img').forEach(({ src }) => { new Image().src = src; });
    setTimeout(ensayar, 250);
  }, 1300));

  // Pinta la carta unos fotogramas, casi invisible: la primera pintada es la cara
  // y así no cae justo cuando la hoja está saliendo del sobre
  async function ensayar() {
    if (ocupado || calma.matches || raiz.classList.contains('abierta')) return;
    Object.assign(carta.style, { opacity: 0.01, pointerEvents: 'none' });
    zona.style.opacity = 0.99;
    raiz.classList.add('abriendo');
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    raiz.classList.remove('abriendo');
    Object.assign(carta.style, { opacity: '', pointerEvents: '' });
    zona.style.opacity = '';
  }

  history.scrollRestoration = 'manual';
  cerrar();
  if (location.hash === '#fotos' || location.hash === '#contador') {
    // Entrada directa (por ejemplo desde el enlace viejo a imegenes.html)
    mostrar();
    addEventListener('DOMContentLoaded', () => {
      document.dispatchEvent(new Event('carta:abierta'));
      $(location.hash).scrollIntoView({ behavior: 'instant' });
    });
  } else {
    llegar();
  }
})();
