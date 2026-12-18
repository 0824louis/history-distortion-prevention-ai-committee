import { coachQuestion, type CoachResult } from "./coach";
import { PERSONAS, getCase, type PersonaId } from "./cases";
import { getIndexForCase } from "./data";
import { askGemini } from "./llm";
import { UPSET_GUIDE, isRude, upsetMessage } from "./rude";
import { outOfScope, redirectGuide, redirectMessage } from "./scope";
import { excerpt, search } from "./retrieve";

export type Evidence = { chunkId: string; docTitle: string; page: string; excerpt: string };

export type ChatResponse =
  | { status: "coach"; coach: CoachResult }
  | { status: "answer"; answer: string; evidence: Evidence[]; demo?: boolean }
  | { status: "unknown"; message: string; guidance: string; upset?: boolean; redirect?: PersonaId }
  | { status: "error"; message: string };

const MIN_COVERAGE = 0.12;
// 같은 질문은 LLM을 다시 부르지 않아 무료 한도를 아낀다.
const ANSWER_CACHE = new Map<string, ChatResponse>();
// 사료에 근거가 없을 때 인물이 직접 하는 말. 사실 주장을 담지 않고 '모른다/기억나지 않는다'는 태도만 연기한다.
const UNKNOWN_LINES: Record<PersonaId, string[]> = {
  family: [
    "글쎄요… 그건 제가 들은 바가 없습니다. 저희도 그 부분은 잘 모릅니다…",
    "그것까지는… 저도 기억이 나지 않습니다. 오래된 일이라서요…",
    "흑… 그 이야기는 저희가 전해 들은 게 없어서 말씀드리기 어렵습니다.",
  ],
  participant: [
    "그건… 기억이 나지 않습니다. 오래전 일이라서요…",
    "글쎄요… 그 부분은 제가 말씀드릴 수 있는 게 없습니다.",
    "저도 정확히는 모르겠습니다… 그때 일을 다 기억하지는 못합니다.",
  ],
  commander: [
    "…그 부분은 정확히 기억이 나지 않습니다. 말씀드리기 어렵습니다.",
    "글쎄요… 제가 분명히 말씀드릴 수 있는 내용이 아닙니다.",
    "돌이켜 봐도… 그 대목은 기억이 선명하지 않습니다.",
  ],
};
export const UNKNOWN_TEXT = UNKNOWN_LINES.family[0];

// 사료는 '희생'이라는 말을 주로 쓰므로, 같은 뜻의 일상어를 맞춰 검색한다.
function searchQuery(question: string): string {
  return question.replace(/(돌아가\S*|사망\S*|숨지\S*|숨졌\S*|목숨을?\s*잃\S*|죽임을?\s*당\S*|죽었\S*|죽은|죽음)/g, "희생되");
}

// 답이 없을 때, 이 질문을 대신 물어볼 만한 다른 인터뷰 대상을 안내한다. 사실 주장은 아니다.
const SUGGEST_LABEL: Record<PersonaId, string> = { family: "피해 유족", participant: "가해 관여자", commander: "책임자" };
function suggest(persona: PersonaId, question: string): string {
  let to: PersonaId;
  if (/(가족|유족|이후|그 후|그후|제사|살아|삶|남은)/.test(question)) to = "family";
  else if (/(지시|명령|작전|책임|규모|전체|몇|결정|원인|이유|왜|배경)/.test(question)) to = "commander";
  else to = "participant";
  if (to === persona) to = persona === "commander" ? "participant" : "commander";
  return `💡 이 질문은 '${SUGGEST_LABEL[to]}'에게 물어보면 더 알 수 있을지도 모릅니다. `;
}

function unknown(caseId: string, persona: PersonaId, question = ""): ChatResponse {
  const c = getCase(caseId)!;
  const lines = UNKNOWN_LINES[persona];
  let h = 0;
  for (const ch of question) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return {
    status: "unknown",
    message: lines[h % lines.length],
    guidance: `${suggest(persona, question)}또는 진실화해위원회 2022년 하반기 조사보고서 ${c.report} ${c.pages}쪽 중 ${PERSONAS[persona].lookFor}을(를) 직접 찾아보세요.`,
  };
}

export async function handleChat(input: {
  caseId: string;
  persona: PersonaId;
  question: string;
  skipCoach?: boolean;
}): Promise<ChatResponse> {
  const { caseId, persona, skipCoach } = input;
  const question = input.question.trim();
  if (!getCase(caseId) || !PERSONAS[persona] || question.length === 0 || question.length > 300) {
    return { status: "error", message: "요청이 올바르지 않습니다." };
  }

  if (isRude(question)) {
    return { status: "unknown", message: upsetMessage(persona, question), guidance: UPSET_GUIDE, upset: true };
  }

  const other = outOfScope(persona, question);
  if (other) {
    return { status: "unknown", message: redirectMessage(persona, other, question), guidance: redirectGuide(other), redirect: other };
  }

  if (!skipCoach) {
    const coach = coachQuestion(question);
    if (coach.warn) return { status: "coach", coach };
  }

  const index = getIndexForCase(caseId);
  if (!index) return { status: "error", message: "해당 사건의 사료를 찾을 수 없습니다." };

  const hits = search(index, searchQuery(question), PERSONAS[persona].hint, 4);
  if (hits.length === 0 || hits[0].coverage < MIN_COVERAGE) return unknown(caseId, persona, question);

  const toEvidence = (ids: Set<string>) =>
    hits
      .filter((h) => ids.has(h.chunk.chunk_id))
      .map((h) => ({
        chunkId: h.chunk.chunk_id,
        docTitle: h.chunk.doc_title,
        page: h.chunk.page,
        excerpt: excerpt(h.chunk.text),
      }));

  const demo = (note: string): ChatResponse => ({
    status: "answer",
    demo: true,
    answer: note,
    evidence: toEvidence(new Set(hits.slice(0, 2).map((h) => h.chunk.chunk_id))),
  });

  if (!process.env.GEMINI_API_KEY) {
    return demo("(데모 모드: LLM 키가 없어 검색된 사료 원문만 보여 줍니다.)");
  }

  try {
    const cacheKey = `${caseId}|${persona}|${question.replace(/\s+/g, " ")}`;
    const cached = ANSWER_CACHE.get(cacheKey);
    if (cached) return cached;
    const llm = await askGemini(persona, question, hits.map((h) => h.chunk));
    if (llm.upset) {
      return { status: "unknown", message: upsetMessage(persona, question), guidance: UPSET_GUIDE, upset: true };
    }
    // 모델이 주장한 id 중 실제로 제공한 사료만 근거로 인정한다.
    const evidence = toEvidence(new Set(llm.used));
    if (!llm.found || !llm.answer.trim() || evidence.length === 0) return unknown(caseId, persona, question);
    const result: ChatResponse = { status: "answer", answer: llm.answer, evidence };
    ANSWER_CACHE.set(cacheKey, result);
    return result;
  } catch {
    return demo("(데모 모드: LLM 호출이 실패하거나 무료 한도를 넘어 검색된 사료 원문만 보여 줍니다.)");
  }
}
