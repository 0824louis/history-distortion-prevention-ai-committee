import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { buildIndex, type Chunk, type Index } from "./retrieve";

let cache: Map<string, Index> | null = null;
let allRows: Chunk[] | null = null;

// 목차 청크(점선)와 지나치게 짧은 청크는 검색 대상에서 뺀다.
function isToc(c: Chunk) {
  return /·{6,}|\.{6,}/.test(c.text);
}

function isUseful(c: Chunk) {
  return !isToc(c) && c.text.length >= 60;
}

function loadRows(): Chunk[] {
  if (!allRows) {
    const file = path.join(process.cwd(), "data", "source_chunks.csv");
    allRows = parse(fs.readFileSync(file, "utf-8"), {
      columns: true,
      bom: true,
      skip_empty_lines: true,
    }) as Chunk[];
  }
  return allRows;
}

// 인용된 청크가 속한 쪽 전체(또는 같은 사건의 다른 쪽)를 돌려준다.
export function getSourcePage(chunkId: string, page?: number) {
  const rows = loadRows();
  const base = rows.find((r) => r.chunk_id === chunkId);
  if (!base) return undefined;
  const sameCase = rows.filter((r) => r.case_id === base.case_id && !isToc(r));
  const pages = sameCase.map((r) => Number(r.page));
  const target = page ?? Number(base.page);
  const chunks = sameCase.filter((r) => Number(r.page) === target);
  if (!chunks.length) return undefined;
  return {
    docTitle: base.doc_title,
    page: target,
    minPage: Math.min(...pages),
    maxPage: Math.max(...pages),
    sourceType: base.source_type,
    chunks: chunks.map((c) => ({ id: c.chunk_id, text: c.text })),
  };
}

export function getIndexForCase(caseId: string): Index | undefined {
  if (!cache) {
    const rows = loadRows();
    const byCase = new Map<string, Chunk[]>();
    for (const r of rows.filter(isUseful)) {
      byCase.set(r.case_id, [...(byCase.get(r.case_id) ?? []), r]);
    }
    cache = new Map([...byCase].map(([id, chunks]) => [id, buildIndex(chunks)]));
  }
  return cache.get(caseId);
}
