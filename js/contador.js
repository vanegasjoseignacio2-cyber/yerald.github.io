/* Los dos relojes. Cada uno cuenta desde el data-inicio de su <article> en index.html. */
(() => {
  const { animate, inView } = Motion;
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const SUAVE = [0.16, 1, 0.3, 1];

  const crear = (clase, texto = '') => Object.assign(document.createElement('span'), { className: clase, textContent: texto });
  const texto = (unidad, n) => (unidad === 'dias' ? String(n) : String(n).padStart(2, '0'));

  function calcular(inicio) {
    const s = Math.max(0, Math.floor((Date.now() - inicio) / 1000));
    return {
      dias: Math.floor(s / 86400),
      horas: Math.floor(s / 3600) % 24,
      minutos: Math.floor(s / 60) % 60,
      segundos: s % 60,
    };
  }

  // La tira de números corre hacia arriba y se queda en el último
  function rodar(cifra, numeros, opciones) {
    cifra.animacion?.stop();
    cifra.dataset.valor = numeros.at(-1);
    const tira = crear('');
    tira.append(...numeros.map((n) => crear('', n)));
    cifra.replaceChildren(tira);
    if (calma.matches || numeros.length < 2) { tira.replaceChildren(tira.lastChild); return; }
    const final = (-100 * (numeros.length - 1)) / numeros.length;
    cifra.animacion = animate(tira, { transform: ['translateY(0%)', `translateY(${final}%)`] }, opciones);
  }

  document.querySelectorAll('.historia').forEach((historia, lado) => {
    const inicio = new Date(historia.dataset.inicio); // sin zona horaria = hora local
    const titulo = historia.querySelector('h3').textContent;
    const lector = historia.querySelector('[data-lector]');
    const corazon = historia.querySelector('.corazon');
    const grupos = [...historia.querySelectorAll('.cifras')];

    function pintar({ entrada = false } = {}) {
      const ahora = calcular(inicio);
      grupos.forEach((grupo) => {
        const { unidad } = grupo.dataset;
        const valor = texto(unidad, ahora[unidad]);
        if (grupo.children.length !== valor.length) {
          grupo.replaceChildren(...[...valor].map(() => crear('cifra')));
          grupo.style.setProperty('--n', valor.length);
        }
        [...valor].forEach((d, i) => {
          const cifra = grupo.children[i];
          if (entrada) {
            const vueltas = Array.from({ length: 11 + Number(d) }, (_, n) => n % 10);
            rodar(cifra, vueltas, { duration: 1.1 + i * 0.25, ease: SUAVE });
          } else if (cifra.dataset.valor !== d) {
            rodar(cifra, cifra.dataset.valor ? [cifra.dataset.valor, d] : [d], { duration: 0.4, ease: SUAVE });
          }
        });
      });
      const frase = `${titulo}: ${ahora.dias} días, ${ahora.horas} horas y ${ahora.minutos} minutos`;
      if (lector.textContent !== frase) lector.textContent = frase;
    }

    /* Late una vez por segundo, solo mientras se está viendo */
    let reloj;
    function tic() {
      pintar();
      if (!calma.matches) animate(corazon, { scale: [1, 1.045, 1, 1.02, 1] }, { duration: 0.6, ease: 'easeOut' });
      reloj = setTimeout(tic, 1000 - (Date.now() % 1000));
    }

    pintar();
    let estrenado = false;
    document.addEventListener('carta:cerrada', () => { estrenado = false; });

    inView(historia.querySelector('.reloj'), () => {
      clearTimeout(reloj);
      if (estrenado || calma.matches) {
        tic();
      } else {
        estrenado = true;
        pintar({ entrada: true });
        // Llegan desde lados opuestos y se encuentran en la diagonal
        animate(corazon, { x: [lado ? 90 : -90, 0], rotate: [lado ? 14 : -14, 0], scale: [0.6, 1] },
          { type: 'spring', duration: 1.1, bounce: 0.3 });
        reloj = setTimeout(() => {
          if ('celebra' in historia.dataset) {
            const r = corazon.getBoundingClientRect();
            window.lanzarCorazones?.({ x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height * 0.45) / innerHeight }, 45);
          }
          tic();
        }, 1700);
      }
      return () => clearTimeout(reloj);
    }, { amount: 0.35 });
  });
})();
