// ================= VISOR DE FOTOS A PANTALLA COMPLETA =================
const visor = document.createElement('div');
visor.id = 'visor';
visor.hidden = true;
visor.innerHTML = `
    <div id="visor-marco"><img id="visor-img" alt=""></div>
    <button id="visor-cerrar" aria-label="Cerrar">✕</button>
    <button id="visor-antes" aria-label="Anterior">‹</button>
    <button id="visor-despues" aria-label="Siguiente">›</button>
    <p id="visor-pie"></p>`;
document.body.appendChild(visor);
const visorImg = visor.querySelector('#visor-img');
const marco = visor.querySelector('#visor-marco');
let fotos = [];
let actual = 0;

// n: posición de la foto a mostrar (da la vuelta al llegar al final)
function mostrar(n) {
    actual = (n + fotos.length) % fotos.length;
    marco.classList.remove('zoom');
    visorImg.src = fotos[actual];
    visor.querySelector('#visor-pie').textContent = `${actual + 1} / ${fotos.length} · toca la foto para ampliar`;
    visor.querySelectorAll('#visor-antes, #visor-despues').forEach(b => b.hidden = fotos.length < 2);
}

// imagen: la foto pulsada; devuelve las fotos entre las que se puede pasar
function grupoDe(imagen) {
    if (imagen.closest('#extras-lista')) {
        return [...document.querySelectorAll('#extras-lista img')].map(i => i.getAttribute('src'));
    }
    const src = imagen.getAttribute('src');
    for (const villa of villas) {
        const suyas = [villa.frontPreview, villa.rearPreview, ...Object.values(interiores[villa.id] ?? {})].filter(Boolean);
        if (suyas.includes(src)) return suyas;
    }
    return [src];
}

document.addEventListener('click', evento => {
    const imagen = evento.target;
    if (!imagen.matches('#gallery-grid img, #modal-img, #extras-lista img')) return;
    fotos = grupoDe(imagen);
    visor.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    mostrar(fotos.indexOf(imagen.getAttribute('src')));
});

function cerrar() {
    visor.hidden = true;
    document.documentElement.style.overflow = '';
}
visor.querySelector('#visor-cerrar').onclick = cerrar;
visor.querySelector('#visor-antes').onclick = () => mostrar(actual - 1);
visor.querySelector('#visor-despues').onclick = () => mostrar(actual + 1);
visorImg.onclick = () => marco.classList.toggle('zoom');
marco.onclick = evento => { if (evento.target === marco) cerrar(); };
document.addEventListener('keydown', evento => {
    if (visor.hidden) return;
    if (evento.key === 'Escape') cerrar();
    if (evento.key === 'ArrowLeft') mostrar(actual - 1);
    if (evento.key === 'ArrowRight') mostrar(actual + 1);
});
