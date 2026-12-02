// Punto de entrada: estado, eventos e importación.
import { parseCenters, saveRaw, loadRaw, clearRaw } from './data.js';
import { search } from './search.js';
import { renderCard, renderFilters, renderDetail, detailAsText } from './render.js';

const PAGE = 120;

const $ = id => document.getElementById(id);
const els = {
  file: $('file-input'), search: $('search'), filters: $('filters'),
  results: $('results'), count: $('count'), toolbar: $('toolbar'),
  dropzone: $('dropzone'), subtitle: $('subtitle'), detail: $('detail'),
  detailBody: $('detail-body'), exportBtn: $('export-btn'), clearBtn: $('clear-btn'),
  toast: $('toast'),
};

const state = {
  data: null, raw: '', fileName: '',
  filters: { province: '', city: '', type: '' },
  view: localStorageGet('directorio11:view') || 'grid',
  shown: PAGE, matches: [], terms: [],
};

function localStorageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function load(text, fileName, persist = true) {
  try {
    state.data = parseCenters(text);
  } catch (err) {
    toast(err instanceof SyntaxError ? 'El archivo no es un JSON válido.' : err.message);
    return;
  }
  state.raw = text;
  state.fileName = fileName;
  state.filters = { province: '', city: '', type: '' };
  els.search.value = '';

  if (persist && !saveRaw(text, fileName)) toast('Cargado, pero es demasiado grande para recordarlo al recargar.');
  else if (persist) toast(`${state.data.centers.length} centros importados`);

  document.body.classList.add('has-data');
  els.toolbar.hidden = false;
  els.dropzone.hidden = true;
  els.exportBtn.hidden = false;
  els.clearBtn.hidden = false;
  els.subtitle.textContent = `${state.data.centers.length.toLocaleString('es')} centros · ${fileName}`;
  drawFilters();
  update();
}

function drawFilters() {
  renderFilters(els.filters, state.data.centers, state.data.roles, state.filters, (role, value) => {
    state.filters[role] = value;
    if (role === 'province') state.filters.city = '';
    drawFilters();
    update();
  });
}

function update() {
  const { matches, terms } = search(state.data.centers, els.search.value, state.filters, state.data.roles);
  state.matches = matches;
  state.terms = terms;
  state.shown = PAGE;
  draw();
}

function draw() {
  const { matches, terms, shown } = state;
  const total = state.data.centers.length;
  els.count.textContent = matches.length === total
    ? `${total.toLocaleString('es')} centros`
    : `${matches.length.toLocaleString('es')} de ${total.toLocaleString('es')} centros`;

  els.results.className = state.view;
  if (!matches.length) {
    els.results.innerHTML = '<p class="empty">Ningún centro coincide con la búsqueda.</p>';
    return;
  }
  const html = matches.slice(0, shown).map(c => renderCard(c, state.data.roles, terms)).join('');
  const more = matches.length > shown
    ? `<button class="btn ghost more" data-more>Ver ${Math.min(PAGE, matches.length - shown)} más</button>`
    : '';
  els.results.innerHTML = html + more;
}

function readFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => load(String(reader.result), file.name);
  reader.onerror = () => toast('No he podido leer el archivo.');
  reader.readAsText(file);
}

// Eventos
els.file.addEventListener('change', () => { readFile(els.file.files[0]); els.file.value = ''; });

let debounce;
els.search.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(update, 80);
});

els.results.addEventListener('click', e => {
  if (e.target.closest('[data-more]')) {
    state.shown += PAGE;
    draw();
    return;
  }
  const card = e.target.closest('.card');
  if (!card) return;
  const center = state.data.centers[Number(card.dataset.index)];
  els.detailBody.innerHTML = renderDetail(center, state.data.roles);
  els.detailBody.querySelector('[data-copy]')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(detailAsText(center));
      toast('Ficha copiada');
    } catch {
      toast('No se pudo copiar');
    }
  });
  els.detail.showModal();
});

els.detail.addEventListener('click', e => { if (e.target === els.detail) els.detail.close(); });

document.querySelectorAll('.view-toggle button').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.view === state.view);
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    try { localStorage.setItem('directorio11:view', state.view); } catch { /* nada */ }
    document.querySelectorAll('.view-toggle button').forEach(b => b.classList.toggle('active', b === btn));
    if (state.data) draw();
  });
});

els.exportBtn.addEventListener('click', () => {
  const rows = state.matches.map(c => c.fields);
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `centros-filtrados-${rows.length}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

els.clearBtn.addEventListener('click', () => {
  if (!confirm('¿Quitar los centros importados de este navegador?')) return;
  clearRaw();
  location.reload();
});

document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== els.search && !els.detail.open && state.data) {
    e.preventDefault();
    els.search.focus();
  }
  if (e.key === 'Escape' && document.activeElement === els.search) {
    els.search.value = '';
    update();
  }
});

// Arrastrar y soltar
let dragDepth = 0;
window.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dragging');
  readFile(e.dataTransfer.files[0]);
});

// Al abrir, recupera el último JSON importado.
const saved = loadRaw();
if (saved?.text) load(saved.text, saved.fileName, false);
