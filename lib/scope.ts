import { PERSONAS, type PersonaId } from "./cases";

// 인물마다 알 수 있는 이야기가 다르다. 자기 역할 밖의 질문은 답하지 않고 알맞은 대상을 알려 준다.
// 사료를 검색하기 전에 질문의 주제만 보고 정하므로 모든 사건에 똑같이 적용된다.
const RESPONSIBILITY = /(책임자|최종\s*책임|책임은?\s*누구|책임져|누가\s*책임|처벌|사과|지휘관|상부|명령권|누가\s*(명령|지시)|명령은?\s*누가|지시는?\s*누가|작전\s*(계획|명령)|명령\s*(체계|경로)|지휘\s*(체계|계통))/;
const FIELD_ACTION = /(누가\s*(쐈|쏘|죽였|죽인|집행)|직접\s*(쏘|죽|총)|총을\s*(쏘|쐈)|어떻게\s*(죽였|처형|집행)|가담한\s*(이유|동기)|왜\s*(쏘|가담))/;
const FAMILY_LIFE = /(유족|제사|남은\s*가족|그\s*후.{0,6}(가족|살|지냈)|이후.{0,6}(가족|살|지냈)|연좌|신청인|명예\s*회복|가족들?은\s*(어떻게|뭘|무엇))/;
const TOTAL = /(몇\s*명|희생자\s*수|사망자\s*수|피해자\s*수|인원|전체\s*규모|총\s*몇|모두\s*몇|규모)/;

export function outOfScope(persona: PersonaId, question: string): PersonaId | null {
  if (persona === "family") {
    if (RESPONSIBILITY.test(question) || TOTAL.test(question)) return "commander";
    if (FIELD_ACTION.test(question)) return "participant";
  } else if (persona === "participant") {
    if (RESPONSIBILITY.test(question)) return "commander";
    if (FAMILY_LIFE.test(question)) return "family";
  } else {
    if (FAMILY_LIFE.test(question)) return "family";
    if (FIELD_ACTION.test(question)) return "participant";
  }
  return null;
}

const LABEL = (id: PersonaId) => PERSONAS[id].label;

// 사실 주장 없이 '그건 내가 답할 일이 아니다'라는 태도만 담는다.
const REDIRECT_LINES: Record<PersonaId, string[]> = {
  family: [
    "…그건 저희 같은 유족이 알 수 있는 일이 아닙니다. '{to}'에게 물어보시는 게 맞을 것 같습니다.",
    "글쎄요… 그 부분은 저희가 말씀드릴 수 있는 게 아니라서요. '{to}'에게 직접 여쭤봐 주세요.",
  ],
  participant: [
    "그건 제가 말씀드릴 수 있는 부분이 아닙니다. '{to}'에게 물어보십시오.",
    "…제 입장에서 답할 수 있는 일이 아닙니다. '{to}'께 물어보시는 게 맞습니다.",
  ],
  commander: [
    "…그 부분은 제가 답할 자리가 아닙니다. '{to}'에게 물어보시기 바랍니다.",
    "그건 제가 말씀드릴 일이 아닙니다. '{to}'에게 직접 물어보시는 게 좋겠습니다.",
  ],
};

export function redirectMessage(persona: PersonaId, to: PersonaId, question: string): string {
  const lines = REDIRECT_LINES[persona];
  let h = 0;
  for (const ch of question) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return lines[h % lines.length].replace("{to}", LABEL(to));
}

export const redirectGuide = (to: PersonaId) =>
  `이 질문은 '${LABEL(to)}'에게 하는 게 맞습니다. 인터뷰 대상마다 알고 있는 이야기가 달라요.`;
