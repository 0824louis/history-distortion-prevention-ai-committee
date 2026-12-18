import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIndex, search, type Chunk } from "../lib/retrieve.ts";

const mk = (id: string, text: string): Chunk => ({
  chunk_id: id,
  case_id: "T",
  doc_title: "테스트",
  page: "1",
  source_type: "결정서",
  text,
});

const index = buildIndex([
  mk("a", "경찰은 1951년 2월 불갑면 주민들을 옴팍골로 끌고 가 총살하였다."),
  mk("b", "인민군은 1950년 7월 마을을 점령하고 인민위원회를 조직하였다."),
  mk("c", "유족들은 시신을 수습하여 뒷산에 매장하였다."),
]);

test("관련 청크를 가장 위에 올린다", () => {
  const hits = search(index, "인민군이 마을을 점령한 뒤 무슨 일이 있었나요");
  assert.equal(hits[0].chunk.chunk_id, "b");
});

test("무관한 질문은 낮은 coverage를 갖는다", () => {
  const hits = search(index, "대통령 선거는 언제 있었나요");
  assert.ok(hits.length === 0 || hits[0].coverage < 0.5);
});
