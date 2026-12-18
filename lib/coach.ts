export type CoachResult = { warn: boolean; reason?: string; tips?: string[] };

const WH = /(왜|어떻게|어떤|어째서|무엇|뭐|누가|누구|언제|어디|어느|무슨|얼마|어떠)/;
const CLOSED_END = /(나요|니까|까요|죠|지요|인가요|인가)\s*[?？]?\s*$/;
const LEADING = /(그렇죠|맞죠|아니었나요|않았나요|않았습니까|했잖아요|였잖아요|당연히|분명히|틀림없이|인정하시죠|인정하나요)/;

const OPEN_TIPS = [
  "왜 그렇게 되었나요?",
  "어떤 상황에서, 어떤 과정으로 일어났나요?",
  "그 일을 뒷받침하는 기록에는 무엇이 있나요?",
];

// 답을 알려 주지 않고, 질문의 형태만 점검한다.
export function coachQuestion(question: string): CoachResult {
  const q = question.trim();
  const plain = q.replace(/[^0-9a-zA-Z가-힣]/g, "");

  if (plain.length < 8) {
    return { warn: true, reason: "질문이 너무 짧습니다. 누가, 언제, 왜 같은 정보를 넣어 구체적으로 물어보세요.", tips: OPEN_TIPS };
  }
  if (LEADING.test(q)) {
    return { warn: true, reason: "답을 정해 놓고 동의를 구하는 유도형 질문입니다. 사실을 묻는 열린 질문으로 바꿔 볼까요?", tips: OPEN_TIPS };
  }
  if (!WH.test(q) && CLOSED_END.test(q)) {
    return { warn: true, reason: "'예/아니오'로만 답할 수 있는 단답형 질문입니다. 열린 질문으로 바꿔 볼까요?", tips: OPEN_TIPS };
  }
  return { warn: false };
}
