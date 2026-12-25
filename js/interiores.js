// ================= FOTOS DE CADA VILLA =================
// Junta fachada, trasera, interiores de img/ y fotos con etiqueta. Solo las que existen.
const MAX_INTERIORES = 10;
const interiores = {}; // por id de villa: { número: ruta de la foto }
const extras = {};     // por id de villa: fotos con etiqueta guardadas en Firebase

// villa: villa cuyas fotos de interior se buscan en img/ (solo la primera vez)
function buscarInteriores(villa) {
    if (interiores[villa.id]) return;
    interiores[villa.id] = {};
    for (let n = 1; n <= MAX_INTERIORES; n++) {
        const ruta = villa.frontPath.replace('-front.jpg', `-interior-${n}.jpg`);
        const imagen = new Image();
        imagen.onload = () => {
            interiores[villa.id][n] = ruta;
            refrescarFotos();
        };
        imagen.src = ruta;
    }
}

// villa: villa mostrada; devuelve [{ clave, nombre, src }]
function listaFotos(villa) {
    const todas = [
        { clave: 'front', nombre: 'Fachada', src: villa.frontPreview },
        { clave: 'rear', nombre: 'Trasera', src: villa.rearPreview },
        ...Object.entries(interiores[villa.id] ?? {}).map(([n, src]) => ({ clave: `int-${n}`, nombre: 'Interior', src })),
        ...(extras[villa.id] ?? [])
    ].filter(foto => foto.src);
    const total = {};
    const contador = {};
    todas.forEach(f => total[f.nombre] = (total[f.nombre] || 0) + 1);
    return todas.map(f => {
        contador[f.nombre] = (contador[f.nombre] || 0) + 1;
        return { ...f, nombre: total[f.nombre] > 1 ? `${f.nombre} ${contador[f.nombre]}` : f.nombre };
    });
}

// Escapa el texto de las etiquetas antes de meterlo en el HTML
function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

// fotos: lista de la villa; activa: foto visible; alPulsar: código para cambiar de foto
function botonesFotos(fotos, activa, alPulsar) {
    if (fotos.length < 2) return '';
    return fotos.map(f => `
        <button onclick="${alPulsar(f.clave)}" class="shrink-0 px-3 py-1 rounded-lg text-[11px] font-medium border border-borderSubtle ${f.clave === activa.clave ? 'bg-gold text-obsidian' : 'bg-obsidian/85 text-zinc-300'}">${escapar(f.nombre)}</button>
    `).join('');
}

function refrescarFotos() {
    renderGallery();
    if (currentModalVillaId) updateModalImage();
}
