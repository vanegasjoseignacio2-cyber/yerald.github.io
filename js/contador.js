function actualizarContador() {
  const inicio = new Date("July 20, 2025 15:59:00"); 
  const ahora = new Date();
  const diferencia = ahora - inicio;

  const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
  const horas = Math.floor((diferencia / (1000 * 60 * 60)) % 24);
  const minutos = Math.floor((diferencia / (1000 * 60)) % 60);
  const segundos = Math.floor((diferencia / 1000) % 60);

  document.getElementById("tiempo").textContent =
    ` 💗${dias} días, ${horas} horas, ${minutos} minutos, ${segundos} segundos  💗`;
}

setInterval(actualizarContador, 1000);

const imagenes = [
  "./img/uno.jpg",
  "./img/dos.jpg",
  "./img/tres.jpg",
  "./img/cuatro.jpg"
];

let indice = 0;
const imgElement = document.getElementById("carrusel");

setInterval(() => {
  indice = (indice + 1) % imagenes.length;
  imgElement.style.opacity = 0;

  setTimeout(() => {
    imgElement.src = imagenes[indice];
    imgElement.style.opacity = 1;
  }, 500); // tiempo de transición
}, 3000); // cambia cada 3 segundos