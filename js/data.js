// Lectura del JSON, detección de campos y guardado local.
import { fold } from './text.js';

const STORAGE_KEY = 'directorio11:data';

// Nombres de campo habituales para cada papel (sin acentos, en minúsculas).
const ROLES = {
  name:     ['nombre', 'nombre centro', 'nombrecentro', 'centro', 'denominacion', 'name', 'razon social', 'descripcion', 'titulo'],
  code:     ['codigo', 'codigo centro', 'codcentro', 'cod', 'id', 'code', 'numero', 'num', 'referencia'],
  type:     ['tipo', 'tipo centro', 'categoria', 'clase', 'type'],
  address:  ['direccion', 'domicilio', 'calle', 'address', 'via'],
  postal:   ['cp', 'codigo postal', 'codigopostal', 'postal', 'zip'],
  city:     ['localidad', 'municipio', 'poblacion', 'ciudad', 'city', 'town'],
  province: ['provincia', 'province', 'region'],
  phone:    ['telefono', 'tlf', 'tfno', 'tel', 'movil', 'phone'],
  email:    ['email', 'e-mail', 'correo', 'mail', 'correo electronico'],
};

function normKey(key) {
  return fold(key).replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ');
}

// Aplana objetos anidados: { direccion: { cp: 1 } } → { 'direccion.cp': 1 }
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else if (Array.isArray(v)) out[key] = v.map(x => (typeof x === 'object' ? JSON.stringify(x) : x)).join(', ');
    else out[key] = v;
  }
  return out;
}

// Encuentra la lista de centros en estructuras habituales.
function extractList(json) {
  if (Array.isArray(json)) return json;
  if (json && typeof json === 'object') {
    const arrays = Object.values(json).filter(Array.isArray);
    if (arrays.length) return arrays.sort((a, b) => b.length - a.length)[0];
    const values = Object.entries(json);
    if (values.length && values.every(([, v]) => v && typeof v === 'object')) {
      return values.map(([id, v]) => ({ id, ...v }));
    }
  }
  throw new Error('No encuentro una lista de centros en el JSON.');
}

function detectRoles(keys) {
  const roles = {};
  for (const [role, candidates] of Object.entries(ROLES)) {
    // Primero coincidencia exacta con la última parte de la clave, luego parcial.
    const exact = keys.find(k => candidates.includes(normKey(k.split('.').pop())))
      ?? keys.find(k => candidates.includes(normKey(k)));
    const partial = exact ?? keys.find(k => candidates.some(c => c.length > 3 && normKey(k).includes(c)));
    if (partial && !Object.values(roles).includes(partial)) roles[role] = partial;
  }
  if (!roles.name) {
    // Si no hay nombre reconocible, usamos el primer campo de texto.
    roles.name = keys.find(k => k !== roles.code) ?? keys[0];
  }
  return roles;
}

export function parseCenters(text) {
  const list = extractList(JSON.parse(text));
  const rows = list
    .filter(item => item && typeof item === 'object')
    .map(item => flatten(item));
  if (!rows.length) throw new Error('El JSON no contiene centros.');

  const keys = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const roles = detectRoles(keys);

  const centers = rows.map((fields, index) => ({
    index,
    fields,
    haystack: fold(Object.values(fields).join(' ')),
    nameFold: fold(fields[roles.name]),
    codeFold: fold(fields[roles.code]),
  }));

  return { centers, keys, roles };
}

export function saveRaw(text, fileName) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, fileName, date: Date.now() }));
    return true;
  } catch {
    return false; // Archivo demasiado grande o almacenamiento no disponible.
  }
}

export function loadRaw() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function clearRaw() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* nada */ }
}
