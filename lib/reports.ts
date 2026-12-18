import fs from "node:fs";
import path from "node:path";

const NOTICE_BASE = "https://www.jinsil.go.kr/fnt/nac/selectNoticeDetail.do?bbsId=BBSMSTR_000000000714&nttId=";

// 진실화해위원회 2022년 하반기 조사보고서 권별 공지 페이지(nttId)
const NOTICE_ID: Record<string, string> = { "3": "317854", "4": "317856" };

export function reportLinks(docTitle: string, page: number) {
  const vol = docTitle.match(/제(\d+)권/)?.[1];
  if (!vol) return { noticeUrl: null, pdfUrl: null };
  // 보고서 PDF는 저장소에 넣지 않고, 있으면 public/reports/volN.pdf 로 로컬에서만 연결한다.
  const hasPdf = fs.existsSync(path.join(process.cwd(), "public", "reports", `vol${vol}.pdf`));
  return {
    noticeUrl: NOTICE_ID[vol] ? NOTICE_BASE + NOTICE_ID[vol] : null,
    pdfUrl: hasPdf ? `/reports/vol${vol}.pdf#page=${page}` : null,
  };
}
