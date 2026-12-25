// ================= FOTOS DE INTERIOR =================
// Se buscan solas en img/ con nombres como miami-interior-1.jpg, miami-interior-2.jpg...
const MAX_INTERIORES = 10;
const interiores = {}; // por id de villa: { número: ruta de la foto }

// villa: villa de la que queremos la ruta; n: número de interior
function rutaInterior(villa, n) {
    return villa.frontPath.replace('-front.jpg', `-interior-${n}.jpg`);
}

// villa: villa cuyas fotos de interior se buscan (solo la primera vez)
function buscarInteriores(villa) {
    if (interiores[villa.id]) return;
    interiores[villa.id] = {};
    for (let n = 1; n <= MAX_INTERIORES; n++) {
        const imagen = new Image();
        imagen.onload = () => {
            interiores[villa.id][n] = rutaInterior(villa, n);
            renderGallery();
            if (currentModalVillaId === villa.id) updateModalImage();
        };
        imagen.src = rutaInterior(villa, n);
    }
}

// villa: villa mostrada; vista: 'front', 'rear' o 'int-1', 'int-2'...
function fotoDe(villa, vista) {
    if (vista === 'front') return { src: villa.frontPreview, ruta: villa.frontPath, nombre: 'Fachada delantera' };
    if (vista === 'rear') return { src: villa.rearPreview, ruta: villa.rearPath, nombre: 'Parte trasera' };
    const n = Number(vista.split('-')[1]);
    return { src: interiores[villa.id]?.[n], ruta: rutaInterior(villa, n), nombre: `Interior ${n}` };
}

// villa: villa a la que pertenece; vista: hueco elegido; url: foto temporal subida
function guardarFoto(villa, vista, url) {
    if (vista === 'front' || vista === 'rear') window.guardarFotoVilla?.(villa, vista, url);
    if (vista === 'front') villa.frontPreview = url;
    else if (vista === 'rear') villa.rearPreview = url;
    else (interiores[villa.id] ??= {})[vista.split('-')[1]] = url;
}

// villa: villa mostrada; vista: vista activa; alPulsar: función que cambia de vista
function botonesInterior(villa, vista, alPulsar) {
    const numeros = Object.keys(interiores[villa.id] ?? {});
    return (numeros.length ? numeros : ['1']).map(n => `
        <button onclick="${alPulsar(`int-${n}`)}" class="w-7 h-7 rounded-lg text-[11px] font-medium border border-borderSubtle ${vista === `int-${n}` ? 'bg-gold text-obsidian' : 'bg-obsidian/85 text-zinc-300'}">${n}</button>
    `).join('');
}
