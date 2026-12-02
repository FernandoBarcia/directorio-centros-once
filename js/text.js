// Utilidades de texto: normalización sin acentos, escape y resaltado.

export function fold(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Resalta los términos buscados respetando acentos y mayúsculas del original.
export function highlight(value, terms) {
  const text = String(value ?? '');
  if (!terms.length || !text) return escapeHtml(text);

  // Construimos una versión "plegada" carácter a carácter para mapear posiciones.
  const chars = [...text];
  const folded = chars.map(c => fold(c) || c);
  const flat = folded.join('');
  const map = [];
  folded.forEach((f, i) => { for (let k = 0; k < f.length; k++) map.push(i); });

  const marks = new Array(chars.length).fill(false);
  for (const term of terms) {
    let from = 0;
    while (term && (from = flat.indexOf(term, from)) !== -1) {
      for (let k = from; k < from + term.length; k++) marks[map[k]] = true;
      from += term.length;
    }
  }

  let out = '';
  let open = false;
  chars.forEach((c, i) => {
    if (marks[i] && !open) { out += '<mark>'; open = true; }
    if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += escapeHtml(c);
  });
  if (open) out += '</mark>';
  return out;
}

export function prettyLabel(key) {
  const last = key.split('.').pop().replace(/[_-]+/g, ' ');
  return last.charAt(0).toUpperCase() + last.slice(1);
}
