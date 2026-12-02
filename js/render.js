// Pintado de tarjetas, filtros y ficha de detalle.
import { escapeHtml, highlight, prettyLabel } from './text.js';

const FILTER_ROLES = [
  ['province', 'Todas las provincias'],
  ['city', 'Todas las localidades'],
  ['type', 'Todos los tipos'],
];

function val(center, roles, role) {
  const key = roles[role];
  return key ? center.fields[key] : undefined;
}

function place(center, roles) {
  const city = val(center, roles, 'city');
  const prov = val(center, roles, 'province');
  const cp = val(center, roles, 'postal');
  return [cp, city, prov && prov !== city ? prov : null].filter(Boolean).join(' · ');
}

export function renderCard(center, roles, terms) {
  const code = val(center, roles, 'code');
  const rows = [
    ['Dirección', val(center, roles, 'address')],
    ['Teléfono', val(center, roles, 'phone')],
    ['Email', val(center, roles, 'email')],
    ['Tipo', val(center, roles, 'type')],
  ].filter(([, v]) => v !== undefined && v !== null && v !== '');

  return `
    <button class="card" data-index="${center.index}">
      ${code != null && code !== '' ? `<span class="card-code">${highlight(code, terms)}</span>` : '<span></span>'}
      <h3>${highlight(val(center, roles, 'name') || 'Sin nombre', terms)}</h3>
      <p class="place">${highlight(place(center, roles), terms)}</p>
      <span class="list-extra">${highlight(val(center, roles, 'phone') ?? '', terms)}</span>
      <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${highlight(v, terms)}</dd>`).join('')}</dl>
    </button>`;
}

export function renderFilters(container, centers, roles, current, onChange) {
  container.innerHTML = '';
  for (const [role, label] of FILTER_ROLES) {
    const key = roles[role];
    if (!key) continue;

    // Las localidades se limitan a la provincia elegida.
    const pool = role === 'city' && current.province
      ? centers.filter(c => String(c.fields[roles.province] ?? '') === current.province)
      : centers;
    const values = [...new Set(pool.map(c => c.fields[key]).filter(v => v !== undefined && v !== null && v !== '').map(String))]
      .sort((a, b) => a.localeCompare(b, 'es'));
    if (values.length < 2 || values.length > 400) continue;

    const select = document.createElement('select');
    select.innerHTML = `<option value="">${label}</option>` +
      values.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
    select.value = values.includes(current[role]) ? current[role] : '';
    select.addEventListener('change', () => onChange(role, select.value));
    container.append(select);
  }
}

function linkify(key, value, roles) {
  const text = escapeHtml(value);
  if (key === roles.email) return `<a href="mailto:${text}">${text}</a>`;
  if (key === roles.phone) return `<a href="tel:${escapeHtml(String(value).replace(/\s+/g, ''))}">${text}</a>`;
  if (/^https?:\/\//i.test(String(value))) return `<a href="${text}" target="_blank" rel="noopener">${text}</a>`;
  return text;
}

export function renderDetail(center, roles) {
  const code = val(center, roles, 'code');
  const address = [val(center, roles, 'address'), place(center, roles)].filter(Boolean).join(', ');
  const rows = Object.entries(center.fields)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `<tr><th>${escapeHtml(prettyLabel(k))}</th><td>${linkify(k, v, roles)}</td></tr>`)
    .join('');

  return `
    ${code ? `<span class="card-code">${escapeHtml(code)}</span>` : ''}
    <h2>${escapeHtml(val(center, roles, 'name') || 'Sin nombre')}</h2>
    <p class="place">${escapeHtml(place(center, roles))}</p>
    <table>${rows}</table>
    <div class="detail-actions">
      <button class="btn ghost" data-copy>Copiar ficha</button>
      ${address ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}">Ver en el mapa</a>` : ''}
    </div>`;
}

export function detailAsText(center) {
  return Object.entries(center.fields)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${prettyLabel(k)}: ${v}`)
    .join('\n');
}
