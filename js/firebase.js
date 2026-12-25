// Conexión con Firebase: base de datos, inicio de sesión e indicador de estado
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, setDoc, updateDoc, getDocsFromServer, writeBatch }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const app = initializeApp({
    apiKey: 'AIzaSyDyuUVmJFmkcAlF1H-UYnzJ3H5ypMHcXaw',
    authDomain: 'villagaraje-82d06.firebaseapp.com',
    projectId: 'villagaraje-82d06',
    storageBucket: 'villagaraje-82d06.firebasestorage.app',
    messagingSenderId: '838436947632',
    appId: '1:838436947632:web:94abba38fc6c40c2225d75'
});
const auth = getAuth(app);
const db = getFirestore(app);
const coleccion = collection(db, 'villas');
let cargadas = false;
export { auth, db };

const estado = document.getElementById('estado-conexion');
const botonSesion = document.getElementById('boton-sesion');
const botonAdd = document.getElementById('boton-add');

function pintarEstado(texto, color) {
    estado.querySelector('span').style.background = color;
    estado.querySelector('b').textContent = texto;
}

// Reduce una foto subida (blob:) para que quepa en la base de datos.
// foto: ruta o dirección temporal; devuelve lo que se va a guardar
// maxAncho: ancho máximo en píxeles; maxLargo: tamaño máximo del texto guardado
export async function preparar(foto, maxAncho = 1600, maxLargo = 450000) {
    if (!foto) return null;
    if (!foto.startsWith('blob:')) return foto;
    const imagen = await createImageBitmap(await (await fetch(foto)).blob());
    let ancho = Math.min(maxAncho, imagen.width);
    let calidad = 0.8;
    let resultado;
    do {
        const lienzo = document.createElement('canvas');
        lienzo.width = ancho;
        lienzo.height = Math.round(imagen.height * ancho / imagen.width);
        lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        resultado = lienzo.toDataURL('image/jpeg', calidad);
        ancho = Math.round(ancho * 0.85);
        calidad = Math.max(0.5, calidad - 0.05);
    } while (resultado.length > maxLargo); // cada documento admite 1 MB como máximo
    return resultado;
}

// villa: objeto de la villa; orden: posición en la galería (menor = antes)
async function guardar(villa, orden) {
    return {
        ...villa,
        orden,
        frontPreview: await preparar(villa.frontPreview),
        rearPreview: await preparar(villa.rearPreview)
    };
}

window.guardarVilla = async villa => {
    try {
        await setDoc(doc(coleccion, villa.id), await guardar(villa, -Date.now()));
    } catch (error) {
        alert('No se ha podido guardar: ' + (error.code || error.message));
    }
};

// Botones "Subir foto" y "Cambiar foto". lado: 'front' o 'rear'; url: foto elegida
window.guardarFotoVilla = async (villa, lado, url) => {
    if (!auth.currentUser) {
        alert('Pulsa Entrar antes de subir la foto, si no, no se guarda.');
        return;
    }
    try {
        await updateDoc(doc(coleccion, villa.id), { [lado + 'Preview']: await preparar(url) });
    } catch (error) {
        alert('No se ha podido guardar la foto: ' + (error.code || error.message));
    }
};

// La primera vez que inicias sesión, copia las villas de data.js a la base de datos
async function subirVillasIniciales() {
    const actuales = await getDocsFromServer(coleccion);
    if (!actuales.empty) return;
    const lote = writeBatch(db);
    for (const [i, villa] of villas.entries()) {
        lote.set(doc(coleccion, villa.id), await guardar(villa, i));
    }
    await lote.commit();
}

// Si una villa no tiene foto guardada pero ya existe en img/, la muestra
function buscarFotos() {
    villas.forEach(villa => ['front', 'rear'].forEach(lado => {
        if (villa[lado + 'Preview']) return;
        const imagen = new Image();
        imagen.onload = () => {
            villa[lado + 'Preview'] = villa[lado + 'Path'];
            renderGallery();
        };
        imagen.src = villa[lado + 'Path'];
    }));
}

const escuchadas = new Set();

// id: villa cuyas fotos con etiqueta queremos mostrar en la galería
function escucharFotos(id) {
    if (escuchadas.has(id)) return;
    escuchadas.add(id);
    onSnapshot(collection(db, 'villas', id, 'fotos'), datos => {
        extras[id] = datos.docs
            .map(d => ({ clave: d.id, ...d.data() }))
            .sort((a, b) => a.creada - b.creada)
            .map(d => ({ clave: d.clave, nombre: d.etiqueta, src: d.datos }));
        refrescarFotos();
    }, error => console.warn('Fotos de ' + id + ': ' + error.code));
}

// Se ejecuta al entrar y cada vez que cambia algo en la base de datos
onSnapshot(coleccion, { includeMetadataChanges: true }, datos => {
    if (datos.metadata.fromCache) pintarEstado('Sin conexión', '#f59e0b');
    else pintarEstado('Conectado · v6', '#22c55e');
    if ((datos.empty && !cargadas) || datos.docChanges().length === 0) return;
    cargadas = true;

    villas = datos.docs.map(d => d.data()).sort((a, b) => a.orden - b.orden);
    villas.forEach(v => { cardViews[v.id] ??= 'front'; });
    updateStats();
    renderFilters();
    renderGallery();
    buscarFotos();
    villas.forEach(villa => escucharFotos(villa.id));
}, error => pintarEstado('Error: ' + error.code, '#ef4444'));

onAuthStateChanged(auth, async usuario => {
    botonSesion.textContent = usuario ? 'Salir' : 'Entrar';
    botonAdd.style.display = usuario ? '' : 'none';
    if (!usuario) return;
    try {
        await subirVillasIniciales();
    } catch (error) {
        alert('Esta cuenta no puede editar (' + error.code + ')');
    }
});

botonSesion.addEventListener('click', async () => {
    try {
        if (auth.currentUser) await signOut(auth);
        else await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
        alert('No se ha podido iniciar sesión: ' + error.code);
    }
});
