// Búsqueda por términos (todos deben aparecer) con orden por relevancia.
import { fold } from './text.js';

export function termsOf(query) {
  return fold(query).split(/\s+/).filter(Boolean);
}

function score(center, terms) {
  let s = 0;
  for (const t of terms) {
    if (center.codeFold === t) s += 100;
    else if (center.codeFold.startsWith(t)) s += 30;
    if (center.nameFold.startsWith(t)) s += 20;
    else if (center.nameFold.includes(t)) s += 10;
  }
  return s;
}

export function search(centers, query, filters, roles) {
  const terms = termsOf(query);
  const active = Object.entries(filters).filter(([, v]) => v);

  const matches = centers.filter(c => {
    for (const [role, value] of active) {
      if (String(c.fields[roles[role]] ?? '') !== value) return false;
    }
    return terms.every(t => c.haystack.includes(t));
  });

  if (terms.length) {
    matches.sort((a, b) => score(b, terms) - score(a, terms) || a.nameFold.localeCompare(b.nameFold, 'es'));
  } else {
    matches.sort((a, b) => a.nameFold.localeCompare(b.nameFold, 'es'));
  }
  return { matches, terms };
}
