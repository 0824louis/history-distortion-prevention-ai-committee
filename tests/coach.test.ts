import { test } from "node:test";
import assert from "node:assert/strict";
import { coachQuestion } from "../lib/coach.ts";

test("짧은 질문은 경고한다", () => {
  assert.equal(coachQuestion("왜요?").warn, true);
});

test("단답형(예/아니오) 질문은 경고한다", () => {
  assert.equal(coachQuestion("그때 경찰이 마을에 왔나요?").warn, true);
});

test("유도형 질문은 경고한다", () => {
  assert.equal(coachQuestion("경찰이 명령을 내린 것이 맞죠?").warn, true);
});

test("열린 질문은 통과한다", () => {
  assert.equal(coachQuestion("당시 마을 사람들은 왜 희생되었나요?").warn, false);
  assert.equal(coachQuestion("사건은 어떻게 진행되었는지 설명해 주세요").warn, false);
});
