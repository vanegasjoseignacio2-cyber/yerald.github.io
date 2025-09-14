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

const imagenes = document.querySelectorAll("#galeria img");
let indice = 0;

function mostrarImagen() {
  imagenes.forEach((img, i) => {
    img.classList.remove("active");
    if (i === indice) {
      img.classList.add("active");
    }
  });

  indice = (indice + 1) % imagenes.length;
}

mostrarImagen(); // Mostrar la primera al inicio
setInterval(mostrarImagen, 3000);
