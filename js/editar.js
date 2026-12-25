// Editar y borrar villas, y galería de fotos con etiqueta (requiere sesión para modificar)
import { auth, db, preparar } from './firebase.js?v=6';
import { collection, doc, addDoc, updateDoc, deleteDoc, getDocs, onSnapshot }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { onAuthStateChanged }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

const $ = id => document.getElementById(id);
const formulario = $('add-villa-form');
const titulo = document.querySelector('#add-modal h2');
const botonGuardar = formulario.querySelector('[type="submit"]');
let editando = null;          // id de la villa que se está editando
let dejarDeEscuchar = null;   // corta la escucha de las fotos de la ficha anterior

const fotosDe = id => collection(db, 'villas', id, 'fotos');
const avisar = error => alert('No se ha podido hacer: ' + (error.code || error.message));

// id: villa a editar, o null para una villa nueva
function prepararFormulario(id) {
    editando = id;
    formulario.reset();
    $('new-front-label').textContent = $('new-rear-label').textContent = 'Haz clic para seleccionar';
    titulo.textContent = id ? 'Editar propiedad' : 'Añadir propiedad a la galería';
    botonGuardar.textContent = id ? 'Guardar cambios' : 'Guardar en la galería';
}

const abrirNueva = window.openAddModal;
window.openAddModal = () => { prepararFormulario(null); abrirNueva(); };

// id: villa a editar
function editar(id) {
    const villa = villas.find(v => v.id === id);
    prepararFormulario(villa.id);
    $('new-name').value = villa.name;
    $('new-location').value = villa.location;
    $('new-country').value = villa.country;
    $('new-style').value = villa.style;
    $('new-desc').value = villa.description;
    $('new-cars').value = villa.cars.join(', ');
    closeDetailModal();
    abrirNueva();
}

const crear = window.handleAddVilla;
// evento: envío del formulario
window.handleAddVilla = async evento => {
    if (!editando) return crear(evento);
    evento.preventDefault();
    const valor = id => $(id).value.trim();
    const cambios = {
        name: valor('new-name'),
        location: valor('new-location'),
        country: valor('new-country'),
        style: valor('new-style'),
        description: valor('new-desc'),
        cars: valor('new-cars').split(',').map(c => c.trim()).filter(Boolean)
    };
    botonGuardar.disabled = true;
    try {
        for (const [lado, campo] of [['front', 'new-front-file'], ['rear', 'new-rear-file']]) {
            const archivo = $(campo).files[0];
            if (archivo) cambios[lado + 'Preview'] = await preparar(URL.createObjectURL(archivo));
        }
        await updateDoc(doc(db, 'villas', editando), cambios);
        resetFilters();
        closeAddModal();
    } catch (error) {
        avisar(error);
    }
    botonGuardar.disabled = false;
};

// id: villa a borrar
async function borrar(id) {
    const villa = villas.find(v => v.id === id);
    if (!confirm(`¿Borrar "${villa.name}" y sus fotos? No se puede deshacer.`)) return;
    try {
        const fotos = await getDocs(fotosDe(villa.id));
        for (const foto of fotos.docs) await deleteDoc(foto.ref);
        await deleteDoc(doc(db, 'villas', villa.id));
        closeDetailModal();
    } catch (error) {
        avisar(error);
    }
}

// Sección que se añade al final de la ficha de la villa
const seccion = document.createElement('div');
seccion.className = 'space-y-3 border-t border-borderSubtle pt-4';
seccion.innerHTML = `
    <h3 class="text-xs uppercase tracking-[0.2em] text-zinc-500">Gestionar fotos con etiqueta</h3>
    <div id="extras-lista" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
    <div id="extras-editor" class="hidden flex-wrap items-center gap-3">
        <input id="extras-etiqueta" list="etiquetas" placeholder="Etiqueta: Salón, Cocina..." class="px-3 py-2 rounded-xl bg-obsidian border border-borderSubtle text-sm text-white">
        <datalist id="etiquetas">
            <option>Interior</option><option>Salón</option><option>Cocina</option><option>Dormitorio</option>
            <option>Baño</option><option>Garaje</option><option>Piscina</option>
        </datalist>
        <label class="cursor-pointer px-4 py-2 rounded-xl border border-gold/50 text-gold text-xs">
            Añadir fotos <input id="extras-archivos" type="file" accept="image/*" multiple class="hidden">
        </label>
        <button id="boton-gemini" class="px-4 py-2 rounded-xl border border-gold/50 text-gold text-xs">✨ Crear con Gemini</button>
        <span class="flex-1"></span>
        <button id="boton-editar" class="px-4 py-2 rounded-xl border border-borderSubtle text-xs text-zinc-200">Editar casa</button>
        <button id="boton-borrar" class="px-4 py-2 rounded-xl border border-red-500/50 text-xs text-red-400">Borrar casa</button>
    </div>`;
$('modal-cars-list').closest('.p-6').appendChild(seccion);

// Aquí se muestra el texto que se le va a pedir a Gemini, por si hay que copiarlo a mano
const textoGemini = document.createElement('textarea');
textoGemini.rows = 4;
textoGemini.readOnly = true;
textoGemini.hidden = true;
textoGemini.className = 'w-full p-3 rounded-xl bg-obsidian border border-borderSubtle text-xs text-zinc-300';
seccion.appendChild(textoGemini);

$('boton-gemini').onclick = () => {
    const villa = villas.find(v => v.id === currentModalVillaId);
    const zona = $('extras-etiqueta').value.trim() || 'Salón';
    textoGemini.value = `Crea una imagen fotorrealista en formato 16:9 de la zona "${zona}" de esta casa. `
        + `Casa: ${villa.name}, en ${villa.location}. Estilo: ${villa.style}. ${villa.description} `
        + `Si aparecen coches, usa solo estos: ${villa.cars.join(', ')}. `
        + 'Mantén los mismos materiales y arquitectura de la foto que adjunto. Sin texto ni personas.';
    textoGemini.hidden = false;
    textoGemini.select();
    navigator.clipboard?.writeText(textoGemini.value).catch(() => {});
    window.open('https://gemini.google.com/app', '_blank', 'noopener');
};
$('boton-editar').onclick = () => editar(currentModalVillaId);
$('boton-borrar').onclick = () => borrar(currentModalVillaId);
window.editarVilla = editar;
window.borrarVilla = borrar;

$('extras-archivos').onchange = async evento => {
    const villaId = currentModalVillaId;
    const etiqueta = $('extras-etiqueta').value.trim() || 'Foto';
    try {
        for (const archivo of evento.target.files) {
            const datos = await preparar(URL.createObjectURL(archivo), 1920, 950000);
            await addDoc(fotosDe(villaId), { etiqueta, datos, creada: Date.now() });
        }
    } catch (error) {
        avisar(error);
    }
    evento.target.value = '';
};

// fotos: documentos de la galería de la villa abierta
function pintar(fotos) {
    const lista = $('extras-lista');
    lista.replaceChildren();
    const contador = {};
    fotos.map(d => ({ ref: d.ref, ...d.data() }))
        .sort((a, b) => a.creada - b.creada)
        .forEach(foto => {
            contador[foto.etiqueta] = (contador[foto.etiqueta] || 0) + 1;
            const nombre = `${foto.etiqueta} ${contador[foto.etiqueta]}`;
            const caja = document.createElement('figure');
            caja.className = 'relative rounded-xl overflow-hidden border border-borderSubtle';
            const imagen = document.createElement('img');
            imagen.src = foto.datos;
            imagen.alt = nombre;
            imagen.className = 'w-full aspect-video object-cover cursor-pointer';
            const pie = document.createElement('figcaption');
            pie.className = 'px-2 py-1 text-xs text-zinc-300';
            pie.textContent = nombre;
            caja.append(imagen, pie);
            if (auth.currentUser) {
                const quitar = document.createElement('button');
                quitar.textContent = '✕';
                quitar.title = 'Borrar foto';
                quitar.className = 'absolute top-1 right-1 w-7 h-7 rounded-lg bg-obsidian/80 text-red-400';
                quitar.onclick = () => confirm(`¿Borrar ${nombre}?`) && deleteDoc(foto.ref).catch(avisar);
                caja.append(quitar);
            }
            lista.append(caja);
        });
    if (!lista.children.length) lista.textContent = 'Todavía no hay más fotos.';
}

function mostrarEditor() {
    seccion.classList.toggle('hidden', !auth.currentUser);
    $('extras-editor').classList.toggle('hidden', !auth.currentUser);
    $('extras-editor').classList.toggle('flex', !!auth.currentUser);
}

const abrirFicha = window.openDetailModal;
// id: villa cuya ficha se abre
window.openDetailModal = id => {
    abrirFicha(id);
    mostrarEditor();
    dejarDeEscuchar?.();
    $('extras-lista').textContent = 'Cargando...';
    textoGemini.hidden = true;
    dejarDeEscuchar = onSnapshot(fotosDe(id), datos => pintar(datos.docs),
        error => { $('extras-lista').textContent = 'No se han podido cargar (' + error.code + ')'; });
};

onAuthStateChanged(auth, usuario => {
    document.body.classList.toggle('editor', !!usuario); // muestra los botones de las tarjetas
    mostrarEditor();
});
