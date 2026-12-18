export type Chunk = {
  chunk_id: string;
  case_id: string;
  doc_title: string;
  page: string;
  source_type: string;
  text: string;
};

export type Hit = { chunk: Chunk; score: number; coverage: number };

export type Index = {
  chunks: Chunk[];
  grams: Map<string, number>[];
  lengths: number[];
  avgLen: number;
  idf: Map<string, number>;
};

export function bigrams(text: string): string[] {
  const out: string[] = [];
  for (const token of text.toLowerCase().split(/[^0-9a-z가-힣]+/)) {
    for (let i = 0; i + 1 < token.length; i++) out.push(token.slice(i, i + 2));
  }
  return out;
}

const STOP_GRAMS = new Set(
  ["나요", "가요", "인가", "무엇", "알려", "려주", "주세", "세요", "어떻", "떻게", "어떤", "왜", "했나", "였나", "있나", "니까", "습니", "설명", "해주", "해 주", "때문", "당시"],
);

export function buildIndex(chunks: Chunk[]): Index {
  const grams = chunks.map((c) => {
    const m = new Map<string, number>();
    for (const g of bigrams(c.text)) m.set(g, (m.get(g) ?? 0) + 1);
    return m;
  });
  const lengths = grams.map((m) => [...m.values()].reduce((a, b) => a + b, 0));
  const avgLen = lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.length);
  const df = new Map<string, number>();
  for (const m of grams) for (const g of m.keys()) df.set(g, (df.get(g) ?? 0) + 1);
  const n = chunks.length;
  const idf = new Map<string, number>();
  for (const [g, d] of df) idf.set(g, Math.log(1 + (n - d + 0.5) / (d + 0.5)));
  return { chunks, grams, lengths, avgLen, idf };
}

// hint 단어는 질문보다 낮은 가중치로 반영한다.
export function search(index: Index, query: string, hint = "", topK = 4): Hit[] {
  const weights = new Map<string, number>();
  for (const g of bigrams(query)) weights.set(g, 1);
  for (const g of bigrams(hint)) if (!weights.has(g)) weights.set(g, 0.25);

  // coverage는 질문 고유의 내용어만 대상으로 한다(hint·질문 어미 제외).
  const maxIdf = Math.log(1 + (index.chunks.length + 0.5) / 0.5);
  const contentGrams = new Set(bigrams(query).filter((g) => !STOP_GRAMS.has(g)));
  const queryTotal = [...contentGrams].reduce((s, g) => s + (index.idf.get(g) ?? maxIdf), 0);
  if (queryTotal === 0) return [];

  const k1 = 1.4;
  const b = 0.75;
  const hits: Hit[] = [];
  index.chunks.forEach((chunk, i) => {
    let score = 0;
    let matched = 0;
    for (const [g, w] of weights) {
      const tf = index.grams[i].get(g);
      const idf = index.idf.get(g);
      if (!tf || !idf) continue;
      score += w * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * index.lengths[i]) / index.avgLen)));
      if (contentGrams.has(g)) matched += idf;
    }
    if (score > 0) hits.push({ chunk, score, coverage: matched / queryTotal });
  });
  return hits.sort((a, b2) => b2.score - a.score).slice(0, topK);
}

export function excerpt(text: string, max = 220): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
