export type PersonaId = "family" | "participant" | "commander";

// lat/lon: 지도 표시용 읍·면 중심의 대략적 위치 (정확한 사건 장소 아님)
export const CASES = [
  { id: "C1", name: "영광 불갑면 옴팍골 사건", short: "영광", region: "전남 영광", role: "피해자 입장", report: "제3권", pages: "65–107", lat: 35.2, lon: 126.52 },
  { id: "C2", name: "거제 군경 희생 사건", short: "거제", region: "경남 거제", role: "가해자 입장", report: "제3권", pages: "444–532", lat: 34.88, lon: 128.62 },
  { id: "C3", name: "해남 송지지서 사건", short: "해남", region: "전남 해남", role: "시대적 맥락", report: "제3권", pages: "254–306", lat: 34.43, lon: 126.42 },
  { id: "C4", name: "함평 월야면 사건", short: "함평", region: "전남 함평", role: "국군에 의한 학살", report: "제3권", pages: "163–217", lat: 35.08, lon: 126.57 },
  { id: "C5", name: "강진 성전면 사건", short: "강진", region: "전남 강진", role: "북한군 등에 의한 학살", report: "제4권", pages: "314–371", lat: 34.75, lon: 126.8 },
    { id: "C6", name: "경산 코발트광산 사건", short: "경산", region: "경북 경산", role: "보도연맹원 학살", report: "제3권", pages: "8–64", lat: 35.83, lon: 128.78 },
    { id: "C7", name: "순창 쌍치면 사건", short: "순창", region: "전북 순창", role: "지방 좌익·빨치산에 의한 학살", report: "제4권", pages: "507–555", lat: 35.5, lon: 127.1 },
    { id: "C8", name: "강화 교동면 사건", short: "강화", region: "인천 강화", role: "연좌 희생", report: "제3권", pages: "232–253", lat: 37.78, lon: 126.27 },
    { id: "C9", name: "서울 지역 전시납북 사건", short: "서울", region: "서울", role: "북한 정권에 의한 납북", report: "제4권", pages: "556–579", lat: 37.57, lon: 126.98 },
] as const;

export const PERSONAS: Record<
  PersonaId,
  { label: string; desc: string; hint: string; role: string; lookFor: string }
> = {
  family: {
    label: "피해 유족",
    desc: "신청인·유족 진술을 바탕으로 재구성한 대표 인물",
    hint: "유족 신청인 진술 희생 가족 시신 수습 목격",
    role: "사료에 기록된 유족·신청인 진술을 바탕으로 재구성한 대표 유족",
    lookFor: "해당 결정서의 '사건 경위' 및 신청인 진술 부분",
  },
  participant: {
    label: "가해 관여자",
    desc: "참고인 면담 기록을 바탕으로 당시 판단 논리를 설명하는 재구성 인물",
    hint: "참고인 면담 진술 경찰 군인 지시 명령 가담 처형",
    role: "사료에 기록된 가해 관여 측 참고인 진술을 바탕으로 재구성한 대표 관여자",
    lookFor: "결정서 뒤쪽 '붙임' 표의 참고인 진술, 가해주체 항목",
  },
  commander: {
    label: "책임자",
    desc: "명령 체계와 상급 지휘를 사료로 설명하는 재구성 인물",
    hint: "명령 지시 사단 연대 작전 치안 책임 지휘 하달 보고",
    role: "사료에 기록된 명령 체계·상급 지휘 관련 내용을 바탕으로 재구성한 책임자 측 대표 인물",
    lookFor: "결정서의 '사건 배경'과 '가해주체' 항목, 국사편찬위원회 FRUS(국제 정세) 자료",
  },
};

export function getCase(id: string) {
  return CASES.find((c) => c.id === id);
}
