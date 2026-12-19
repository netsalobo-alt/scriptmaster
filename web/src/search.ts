import type { CatalogItem, Script, Segment } from './types';

/** Minúsculas, sem acento e só letras/números: "Negociação" e "negociacao" viram a mesma coisa. */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const STOP = new Set(
  'a o e as os de da do das dos que um uma uns umas para pra pro com sem no na nos nas em por meu minha eu ele ela se me te quer diz vai ta esta ou como mais muito'.split(
    ' ',
  ),
);

/**
 * Radical simples: as 5 primeiras letras de palavras longas.
 * Assim "cancelar", "cancelamento" e "cancela" se encontram, e "negociar" acha "negociação".
 */
const stem = (w: string) => (w.length >= 5 ? w.slice(0, 5) : w);

export function queryTokens(q: string) {
  return normalize(q)
    .split(' ')
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

interface Field {
  words: string[];
  weight: number;
}
export type SearchIndex = Map<number, Field[]>;

const words = (s: string) => normalize(s).split(' ').filter(Boolean);

export function buildIndex(scripts: Script[], segments: Segment[], categories: CatalogItem[], objections: CatalogItem[]): SearchIndex {
  const segName = new Map(segments.map((s) => [s.id, s.name]));
  const cat = new Map(categories.map((c) => [c.key, `${c.label} ${c.keywords}`]));
  const obj = new Map(objections.map((o) => [o.key, `${o.label} ${o.keywords}`]));
  const idx: SearchIndex = new Map();
  for (const s of scripts) {
    idx.set(s.id, [
      { words: words(s.title), weight: 6 },
      { words: words(cat.get(s.category) ?? ''), weight: 5 },
      { words: words(s.objection ? obj.get(s.objection) ?? '' : ''), weight: 5 },
      { words: words(s.trigger), weight: 4 },
      { words: words(s.pain), weight: 3 },
      { words: words(s.tags.join(' ')), weight: 3 },
      { words: words(segName.get(s.segmentId) ?? ''), weight: 2 },
      { words: words(s.body), weight: 1 },
    ]);
  }
  return idx;
}

/** Pontua um script: todas as palavras da busca precisam aparecer em algum campo. 0 = fora. */
export function score(index: SearchIndex, id: number, tokens: string[]) {
  const fields = index.get(id);
  if (!fields || tokens.length === 0) return 0;
  let total = 0;
  for (const t of tokens) {
    let best = 0;
    for (const f of fields) {
      if (f.weight > best && f.words.some((w) => w.startsWith(t))) best = f.weight;
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}
