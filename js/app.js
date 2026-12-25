// Estado de la aplicación
let activeCountry = 'Todos';
let activeStyle = 'Todos';
const cardViews = {}; // guarda 'front' o 'rear' por id de villa
let currentModalVillaId = null;
let currentModalView = 'front';

// ================= INICIALIZACIÓN =================
function init() {
    villas.forEach(v => { cardViews[v.id] = 'front'; });
    updateStats();
    renderFilters();
    renderGallery();
}

function updateStats() {
    const uniqueCountries = new Set(villas.map(v => v.country)).size;
    const totalCars = villas.reduce((acc, v) => acc + v.cars.length, 0);
    document.getElementById('stat-villas').textContent = villas.length;
    document.getElementById('stat-countries').textContent = uniqueCountries;
    document.getElementById('stat-cars').textContent = totalCars + '+';
}

// ================= FILTROS =================
function renderFilters() {
    const countries = ['Todos', ...new Set(villas.map(v => v.country))];
    const styles = ['Todos', ...new Set(villas.map(v => v.style))];

    const countryContainer = document.getElementById('country-filters');
    countryContainer.innerHTML = countries.map(country => {
        const isActive = activeCountry === country;
        return `<button onclick="setCountryFilter('${country}')" class="px-3.5 py-1.5 rounded-lg text-xs transition-all border ${
            isActive
                ? 'bg-gold text-obsidian border-gold font-medium'
                : 'bg-obsidian text-zinc-400 border-borderSubtle hover:border-zinc-500 hover:text-zinc-200'
        }">${country}</button>`;
    }).join('');

    const styleContainer = document.getElementById('style-filters');
    styleContainer.innerHTML = styles.map(style => {
        const isActive = activeStyle === style;
        return `<button onclick="setStyleFilter('${style}')" class="px-3.5 py-1.5 rounded-lg text-xs transition-all border ${
            isActive
                ? 'bg-gold/15 text-gold border-gold/60 font-medium'
                : 'bg-obsidian text-zinc-400 border-borderSubtle hover:border-zinc-500 hover:text-zinc-200'
        }">${style}</button>`;
    }).join('');
}

function setCountryFilter(country) {
    activeCountry = country;
    renderFilters();
    renderGallery();
}

function setStyleFilter(style) {
    activeStyle = style;
    renderFilters();
    renderGallery();
}

function resetFilters() {
    activeCountry = 'Todos';
    activeStyle = 'Todos';
    renderFilters();
    renderGallery();
}

// ================= RENDERIZADO DE LA GALERÍA =================
function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    const emptyState = document.getElementById('empty-state');

    const filtered = villas.filter(v => {
        const matchCountry = activeCountry === 'Todos' || v.country === activeCountry;
        const matchStyle = activeStyle === 'Todos' || v.style === activeStyle;
        return matchCountry && matchStyle;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = filtered.map(villa => {
        const view = cardViews[villa.id] || 'front';
        buscarInteriores(villa);
        const { src: imgSrc, ruta: expectedPath, nombre: viewLabel } = fotoDe(villa, view);

        return `
        <article class="bg-surface border border-borderSubtle rounded-2xl overflow-hidden hover:border-gold/40 transition-all duration-300 flex flex-col group shadow-xl shadow-black/30">
            <!-- Área de imagen / placeholder interactivo -->
            <div class="relative aspect-[16/10] bg-obsidian overflow-hidden border-b border-borderSubtle">
                ${imgSrc 
                    ? `<img src="${imgSrc}" alt="${villa.name}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]">`
                    : `
                    <div class="w-full h-full arch-placeholder flex flex-col items-center justify-center p-6 text-center">
                        <div class="w-11 h-11 rounded-full border border-gold/30 bg-gold/5 flex items-center justify-center mb-3">
                            <svg class="w-5 h-5 text-gold/80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.3" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        </div>
                        <p class="text-[11px] uppercase tracking-[0.2em] text-zinc-400">${viewLabel}</p>
                        <code class="mt-1.5 text-xs text-gold bg-surface/90 px-2.5 py-1 rounded-md border border-borderSubtle">${expectedPath}</code>
                        <label class="mt-4 cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface border border-borderSubtle text-xs text-zinc-200 hover:border-gold/60 hover:text-gold transition-colors">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                            Subir foto
                            <input type="file" accept="image/*" class="hidden" onchange="handleCardImageUpload(event, '${villa.id}', '${view}')">
                        </label>
                    </div>
                    `
                }

                <!-- Badge de estilo flotante -->
                <span class="absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] uppercase tracking-widest bg-obsidian/80 backdrop-blur-md border border-borderSubtle text-zinc-200">
                    ${villa.style}
                </span>

                <!-- Toggle Fachada / Trasera -->
                <div class="absolute bottom-3 left-3 inline-flex p-1 rounded-xl bg-obsidian/85 backdrop-blur-md border border-borderSubtle">
                    <button onclick="toggleCardView('${villa.id}', 'front')" class="px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${view === 'front' ? 'bg-gold text-obsidian' : 'text-zinc-300 hover:text-white'}">
                        Fachada
                    </button>
                    <button onclick="toggleCardView('${villa.id}', 'rear')" class="px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${view === 'rear' ? 'bg-gold text-obsidian' : 'text-zinc-300 hover:text-white'}">
                        Trasera
                    </button>
                    <button onclick="toggleCardView('${villa.id}', 'int-1')" class="px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${view.startsWith('int') ? 'bg-gold text-obsidian' : 'text-zinc-300 hover:text-white'}">
                        Interior
                    </button>
                </div>
                ${view.startsWith('int') ? `<div class="absolute top-3 right-3 flex flex-wrap justify-end gap-1 max-w-[60%]">${botonesInterior(villa, view, v => `toggleCardView('${villa.id}', '${v}')`)}</div>` : ''}

                <!-- Botón rápido para cambiar foto si ya está cargada -->
                ${imgSrc ? `
                <label class="absolute bottom-3 right-3 cursor-pointer px-2.5 py-1.5 rounded-lg bg-obsidian/80 backdrop-blur-md border border-borderSubtle text-[10px] uppercase tracking-wider text-zinc-300 hover:text-gold hover:border-gold/50 transition-colors">
                    Cambiar foto
                    <input type="file" accept="image/*" class="hidden" onchange="handleCardImageUpload(event, '${villa.id}', '${view}')">
                </label>
                ` : ''}
            </div>

            <div class="solo-editor gap-2 px-6 pt-4">
                    <button onclick="editarVilla('${villa.id}')" class="px-4 py-2 rounded-xl border border-gold/60 text-xs text-gold">Editar</button>
                    <button onclick="borrarVilla('${villa.id}')" class="px-4 py-2 rounded-xl border border-red-500/60 text-xs text-red-400">Borrar</button>
                </div>

                <!-- Información de la tarjeta -->
            <div class="p-6 flex-1 flex flex-col">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-[11px] uppercase tracking-[0.18em] text-gold flex items-center gap-1.5">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                            ${villa.location}
                        </p>
                        <h2 class="font-serif text-2xl sm:text-3xl text-white mt-1 leading-tight">${villa.name}</h2>
                    </div>
                </div>

                <!-- Resumen de vehículos -->
                <div class="mt-4 flex flex-wrap gap-1.5">
                    ${villa.cars.slice(0, 3).map(car => `
                        <span class="text-[11px] px-2.5 py-1 rounded-md bg-obsidian border border-borderSubtle text-zinc-300">${car}</span>
                    `).join('')}
                    ${villa.cars.length > 3 ? `<span class="text-[11px] px-2.5 py-1 rounded-md bg-gold/10 border border-gold/30 text-gold">+${villa.cars.length - 3} más</span>` : ''}
                </div>

                <div class="mt-6 pt-4 border-t border-borderSubtle/80 flex items-center justify-between">
                    <span class="text-xs text-zinc-500">${villa.cars.length} vehículos en garaje</span>
                    <button onclick="openDetailModal('${villa.id}')" class="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold hover:text-white transition-colors font-medium">
                        Ver detalles y garaje
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                    </button>
                </div>
            </div>
        </article>
        `;
    }).join('');
}

function toggleCardView(villaId, view) {
    cardViews[villaId] = view;
    renderGallery();
}

function handleCardImageUpload(event, villaId, view) {
    const file = event.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const villa = villas.find(v => v.id === villaId);
    if (villa) {
        guardarFoto(villa, view, url);
        renderGallery();
    }
}

// ================= MODAL DE DETALLES =================
function openDetailModal(villaId) {
    const villa = villas.find(v => v.id === villaId);
    if (!villa) return;
    currentModalVillaId = villaId;
    currentModalView = cardViews[villaId] || 'front';

    document.getElementById('modal-location').textContent = villa.location;
    document.getElementById('modal-title').textContent = villa.name;
    document.getElementById('modal-style-badge').textContent = villa.style;
    document.getElementById('modal-desc').textContent = villa.description;
    document.getElementById('modal-car-count').textContent = `${villa.cars.length} vehículos`;

    document.getElementById('modal-cars-list').innerHTML = villa.cars.map((car, index) => `
        <div class="flex items-center gap-3 p-3 rounded-xl bg-obsidian border border-borderSubtle">
            <span class="w-6 h-6 rounded-md bg-gold/10 text-gold text-[11px] font-medium flex items-center justify-center shrink-0">0${index + 1}</span>
            <span class="text-sm text-zinc-200">${car}</span>
        </div>
    `).join('');

    updateModalImage();
    const modal = document.getElementById('detail-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function setModalView(view) {
    currentModalView = view;
    updateModalImage();
}

function updateModalImage() {
    const villa = villas.find(v => v.id === currentModalVillaId);
    if (!villa) return;

    const tabFront = document.getElementById('modal-tab-front');
    const tabRear = document.getElementById('modal-tab-rear');
    const base = 'px-4 py-1.5 rounded-lg text-xs font-medium transition-all ';
    tabFront.className = base + (currentModalView === 'front' ? 'bg-gold text-obsidian' : 'text-zinc-400 hover:text-white');
    tabRear.className = base + (currentModalView === 'rear' ? 'bg-gold text-obsidian' : 'text-zinc-400 hover:text-white');

    const esInterior = currentModalView.startsWith('int');
    document.getElementById('modal-tab-interior').className = 'px-4 py-1.5 rounded-lg text-xs font-medium transition-all ' + (esInterior ? 'bg-gold text-obsidian' : 'text-zinc-400 hover:text-white');
    document.getElementById('modal-interiores').innerHTML = esInterior
        ? botonesInterior(villa, currentModalView, v => `setModalView('${v}')`) : '';

    const imgEl = document.getElementById('modal-img');
    const placeholderEl = document.getElementById('modal-img-placeholder');
    const { src, ruta: path, nombre } = fotoDe(villa, currentModalView);

    if (src) {
        imgEl.src = src;
        imgEl.classList.remove('hidden');
        placeholderEl.classList.add('hidden');
    } else {
        imgEl.classList.add('hidden');
        placeholderEl.classList.remove('hidden');
        document.getElementById('modal-placeholder-title').textContent = nombre + ': sin foto';
        document.getElementById('modal-placeholder-path').textContent = path;
    }
}

function handleModalImageUpload(event) {
    const file = event.target.files[0];
    if (!file || !currentModalVillaId) return;
    const url = URL.createObjectURL(file);
    const villa = villas.find(v => v.id === currentModalVillaId);
    if (villa) {
        guardarFoto(villa, currentModalView, url);
        updateModalImage();
        renderGallery();
    }
}

function closeDetailModal() {
    const modal = document.getElementById('detail-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

// ================= MODAL: AÑADIR NUEVA VILLA =================
function openAddModal() {
    const modal = document.getElementById('add-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeAddModal() {
    const modal = document.getElementById('add-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function updateFileLabel(input, labelId) {
    const label = document.getElementById(labelId);
    label.textContent = input.files.length > 0 ? input.files[0].name : 'Haz clic para seleccionar';
    label.classList.toggle('text-gold', input.files.length > 0);
}

function handleAddVilla(event) {
    event.preventDefault();
    const name = document.getElementById('new-name').value.trim();
    const location = document.getElementById('new-location').value.trim();
    const country = document.getElementById('new-country').value.trim();
    const style = document.getElementById('new-style').value.trim();
    const desc = document.getElementById('new-desc').value.trim() || 'Residencia privada diseñada a medida con integración paisajística y garaje de colección.';
    const cars = document.getElementById('new-cars').value.split(',').map(c => c.trim()).filter(Boolean);

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const frontFile = document.getElementById('new-front-file').files[0];
    const rearFile = document.getElementById('new-rear-file').files[0];

    const newVilla = {
        id: `${slug}-${Date.now()}`,
        name,
        location,
        country,
        style,
        description: desc,
        frontPath: `img/${slug}-front.jpg`,
        rearPath: `img/${slug}-rear.jpg`,
        frontPreview: frontFile ? URL.createObjectURL(frontFile) : null,
        rearPreview: rearFile ? URL.createObjectURL(rearFile) : null,
        cars
    };

    villas.unshift(newVilla);
    window.guardarVilla?.(newVilla); // la guarda en Firebase
    cardViews[newVilla.id] = 'front';

    document.getElementById('add-villa-form').reset();
    document.getElementById('new-front-label').textContent = 'Haz clic para seleccionar';
    document.getElementById('new-rear-label').textContent = 'Haz clic para seleccionar';
    closeAddModal();

    activeCountry = 'Todos';
    activeStyle = 'Todos';
    updateStats();
    renderFilters();
    renderGallery();
}

// ================= MODAL: EXPORTAR JS =================
function openExportModal() {
    const cleanData = villas.map(v => ({
        ...v,
        // Las fotos subidas con el botón (blob:) son temporales y no se exportan
        frontPreview: /^(blob|data):/.test(v.frontPreview) ? null : v.frontPreview,
        rearPreview: /^(blob|data):/.test(v.rearPreview) ? null : v.rearPreview
    }));
    const code = `let villas = ${JSON.stringify(cleanData, null, 4)};`;
    document.getElementById('export-textarea').value = code;
    document.getElementById('copy-feedback').classList.add('opacity-0');
    const modal = document.getElementById('export-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeExportModal() {
    const modal = document.getElementById('export-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function copyExportCode() {
    const textarea = document.getElementById('export-textarea');
    textarea.select();
    document.execCommand('copy');
    const feedback = document.getElementById('copy-feedback');
    feedback.classList.remove('opacity-0');
    setTimeout(() => feedback.classList.add('opacity-0'), 2500);
}

// Cerrar modales al hacer clic fuera
['detail-modal', 'add-modal', 'export-modal'].forEach(id => {
    document.getElementById(id).addEventListener('click', (e) => {
        if (e.target.id === id) {
            e.target.classList.add('hidden');
            e.target.classList.remove('flex');
        }
    });
});

// Arrancar la app
window.addEventListener('DOMContentLoaded', init);
