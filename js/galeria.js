/* Las fotos: caen sobre la página y al tocarlas crecen desde su sitio. */
(() => {
  const { animate, inView, motionValue, styleEffect } = Motion;
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const SUAVE = [0.16, 1, 0.3, 1];

  const marcos = [...document.querySelectorAll('.album li')];
  const botones = [...document.querySelectorAll('.foto')];

  /* ---------- Entrada: caen como fotos impresas ---------- */
  let dejarDeMirar = [];
  document.addEventListener('carta:abierta', () => {
    marcos.forEach((li, i) => {
      animate(li, { opacity: 0 }, { duration: 0 });
      dejarDeMirar.push(inView(li, () => {
        if (calma.matches) {
          animate(li, { opacity: 1 }, { duration: 0.4 });
        } else {
          const lado = i % 2 ? 1 : -1;
          const delay = (i % 3) * 0.09;
          animate(li, { opacity: [0, 1] }, { delay, duration: 0.2 });
          animate(li, { x: [lado * 40, 0], y: [110, 0], rotate: [lado * 16, 0], scale: [1.18, 1] },
            { delay, type: 'spring', duration: 0.95, bounce: 0.24 });
        }
      }, { amount: 0.15 }));
    });
  });
  document.addEventListener('carta:cerrada', () => {
    dejarDeMirar.forEach((parar) => parar());
    dejarDeMirar = [];
  });

  /* ---------- Foto ampliada ---------- */
  const visor = document.querySelector('#visor');
  const fondo = visor.querySelector('.visor-fondo');
  const foto = visor.querySelector('.visor-foto');
  const cuenta = visor.querySelector('.visor-cuenta');
  const controles = visor.querySelectorAll('.visor-boton, .visor-cuenta');

  const x = motionValue(0);
  const y = motionValue(0);
  const scale = motionValue(1);
  const opacity = motionValue(1);
  const clipPath = motionValue('inset(0% 0% 0% 0% round 16px)');
  styleEffect(foto, { x, y, scale, opacity, clipPath });
  const ENTERA = 'inset(0% 0% 0% 0% round 16px)';

  let actual = 0;
  let cerrando = false;
  let turno = 0; // si llega otra orden a mitad de animación, la anterior se abandona

  const quieta = () => { x.jump(0); y.jump(0); scale.jump(1); opacity.jump(1); clipPath.jump(ENTERA); };

  async function poner(i) {
    actual = (i + botones.length) % botones.length;
    const mini = botones[actual].querySelector('img');
    foto.width = mini.getAttribute('width');
    foto.height = mini.getAttribute('height');
    foto.src = mini.src;
    foto.alt = mini.alt;
    cuenta.textContent = `${actual + 1} de ${botones.length}`;
    try { await foto.decode(); } catch { /* se mostrará en cuanto cargue */ }
  }

  // Posición, escala y recorte que dejan la foto grande justo encima de su miniatura
  function sobreMiniatura() {
    const mini = botones[actual].querySelector('img');
    const m = mini.getBoundingClientRect();
    const g = { an: foto.offsetWidth, al: foto.offsetHeight };
    const [px, py] = getComputedStyle(mini).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const s = Math.max(m.width / g.an, m.height / g.al);
    const visX = Math.min(1, m.width / (g.an * s));
    const visY = Math.min(1, m.height / (g.al * s));
    const izq = (1 - visX) * px;
    const arr = (1 - visY) * py;
    const pct = (n) => `${(n * 100).toFixed(2)}%`;
    return {
      x: m.left + m.width / 2 - innerWidth / 2 - (izq + visX / 2 - 0.5) * g.an * s,
      y: m.top + m.height / 2 - innerHeight / 2 - (arr + visY / 2 - 0.5) * g.al * s,
      scale: s,
      clipPath: `inset(${pct(arr)} ${pct(1 - visX - izq)} ${pct(1 - visY - arr)} ${pct(izq)} round ${Math.round(16 / s)}px)`,
    };
  }

  async function abrir(i) {
    const mio = ++turno;
    cerrando = false;
    await poner(i);
    if (mio !== turno) return;
    quieta();
    visor.showModal();
    animate(fondo, { opacity: [0, 1] }, { duration: 0.3 });
    animate(controles, { opacity: [0, 1] }, { delay: calma.matches ? 0 : 0.2, duration: 0.25 });
    if (calma.matches) { opacity.jump(0); animate(opacity, 1, { duration: 0.25 }); return; }

    const desde = sobreMiniatura();
    x.jump(desde.x); y.jump(desde.y); scale.jump(desde.scale); clipPath.jump(desde.clipPath);
    botones[actual].style.visibility = 'hidden';
    const t = { duration: 0.55, ease: SUAVE };
    animate(x, 0, t); animate(y, 0, t); animate(clipPath, ENTERA, t);
    await animate(scale, 1, t);
    botones.forEach((b) => { b.style.visibility = ''; });
  }

  async function cerrar() {
    if (cerrando || !visor.open) return;
    cerrando = true;
    const mio = ++turno;
    const destino = botones[actual];
    destino.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    // Si la miniatura todavía no había aparecido, que esté ahí al volver
    animate(marcos[actual], { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }, { duration: 0 });

    animate(controles, { opacity: 0 }, { duration: 0.12 });
    animate(fondo, { opacity: 0 }, { duration: 0.32 });
    if (calma.matches) {
      await animate(opacity, 0, { duration: 0.2 });
    } else {
      await new Promise(requestAnimationFrame);
      const hasta = sobreMiniatura();
      destino.style.visibility = 'hidden';
      const t = { duration: 0.38, ease: [0.3, 0, 0.1, 1] };
      animate(x, hasta.x, t); animate(y, hasta.y, t); animate(clipPath, hasta.clipPath, t); animate(opacity, 1, t);
      await animate(scale, hasta.scale, t);
    }
    if (mio === turno && visor.open) visor.close();
  }

  visor.addEventListener('close', () => {
    cerrando = false;
    turno++;
    botones.forEach((b) => { b.style.visibility = ''; });
    botones[actual].focus({ preventScroll: true });
  });

  async function pasar(dir) {
    if (cerrando) return;
    const mio = ++turno;
    const paso = Math.min(innerWidth * 0.5, 420);
    if (!calma.matches) animate(x, -dir * paso, { duration: 0.16, ease: 'easeIn' });
    await animate(opacity, 0, { duration: 0.16 });
    if (mio !== turno) return;
    await poner(actual + dir);
    if (mio !== turno) return;
    y.jump(0); scale.jump(1); clipPath.jump(ENTERA);
    x.jump(calma.matches ? 0 : dir * paso);
    animate(opacity, 1, { duration: 0.2 });
    animate(x, 0, { type: 'spring', duration: 0.5, bounce: 0.12 });
  }

  botones.forEach((b, i) => b.addEventListener('click', () => abrir(i)));
  visor.querySelector('.visor-cerrar').addEventListener('click', cerrar);
  visor.querySelector('.visor-anterior').addEventListener('click', () => pasar(-1));
  visor.querySelector('.visor-siguiente').addEventListener('click', () => pasar(1));
  fondo.addEventListener('click', cerrar);
  visor.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') pasar(1);
    if (e.key === 'ArrowLeft') pasar(-1);
  });

  /* Deslizar: a los lados cambia de foto, hacia abajo la cierra */
  let toque = null;
  foto.addEventListener('pointerdown', (e) => {
    if (cerrando || !e.isPrimary) return;
    toque = { x: e.clientX, y: e.clientY };
    foto.setPointerCapture(e.pointerId);
  });
  foto.addEventListener('pointermove', (e) => {
    if (!toque) return;
    const dx = e.clientX - toque.x;
    const dy = e.clientY - toque.y;
    toque.eje ??= Math.hypot(dx, dy) > 8 ? (Math.abs(dx) > Math.abs(dy) ? 'x' : 'y') : undefined;
    if (toque.eje === 'x') x.set(dx);
    if (toque.eje === 'y') { y.set(Math.max(0, dy)); scale.set(1 - Math.min(0.25, Math.max(0, dy) / 1200)); }
  });
  const soltar = () => {
    if (!toque) return;
    const { eje } = toque;
    toque = null;
    const resorte = { type: 'spring', duration: 0.45, bounce: 0.2 };
    if (eje === 'x' && (Math.abs(x.get()) > 70 || Math.abs(x.getVelocity()) > 500)) return pasar(x.get() < 0 ? 1 : -1);
    if (eje === 'y' && (y.get() > 110 || y.getVelocity() > 600)) return cerrar();
    animate(x, 0, resorte); animate(y, 0, resorte); animate(scale, 1, resorte);
  };
  foto.addEventListener('pointerup', soltar);
  foto.addEventListener('pointercancel', soltar);
})();
