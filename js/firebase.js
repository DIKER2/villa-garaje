// Conexión con Firebase: base de datos, inicio de sesión e indicador de estado
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, setDoc, getDocsFromServer, writeBatch }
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

const estado = document.getElementById('estado-conexion');
const botonSesion = document.getElementById('boton-sesion');
const botonAdd = document.getElementById('boton-add');

function pintarEstado(texto, color) {
    estado.querySelector('span').style.background = color;
    estado.querySelector('b').textContent = texto;
}

// Las fotos subidas desde el navegador (blob:) son temporales y no se guardan
const limpiar = foto => (!foto || foto.startsWith('blob:')) ? null : foto;

// villa: objeto de la villa; orden: posición en la galería (menor = antes)
function guardar(villa, orden) {
    return {
        ...villa,
        orden,
        frontPreview: limpiar(villa.frontPreview),
        rearPreview: limpiar(villa.rearPreview)
    };
}

window.guardarVilla = async villa => {
    try {
        await setDoc(doc(coleccion, villa.id), guardar(villa, -Date.now()));
    } catch (error) {
        alert('No se ha podido guardar: ' + error.code);
    }
};

// La primera vez que inicias sesión, copia las villas de data.js a la base de datos
async function subirVillasIniciales() {
    const actuales = await getDocsFromServer(coleccion);
    if (!actuales.empty) return;
    const lote = writeBatch(db);
    villas.forEach((villa, i) => lote.set(doc(coleccion, villa.id), guardar(villa, i)));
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

// Se ejecuta al entrar y cada vez que cambia algo en la base de datos
onSnapshot(coleccion, { includeMetadataChanges: true }, datos => {
    if (datos.metadata.fromCache) pintarEstado('Sin conexión', '#f59e0b');
    else pintarEstado('Conectado', '#22c55e');
    if (datos.empty || datos.docChanges().length === 0) return;

    villas = datos.docs.map(d => d.data()).sort((a, b) => a.orden - b.orden);
    villas.forEach(v => { cardViews[v.id] ??= 'front'; });
    updateStats();
    renderFilters();
    renderGallery();
    buscarFotos();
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
