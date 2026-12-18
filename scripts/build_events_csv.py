"""진실화해위원회 사건 목록(xlsx) -> data/events.csv, data/source_chunks.csv(빈 템플릿) 생성."""
import csv
import re
import sys
from pathlib import Path

import openpyxl

SHEET = "한국전쟁 발발 전후 민간인 희생 사건"


PROVINCE = re.compile(r"^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)")


def norm(v):
    return re.sub(r"\s+", " ", str(v)).strip() if v is not None else ""


def iso_date(s):
    m = re.match(r"(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})", s)
    return f"{m[1]}-{int(m[2]):02d}-{int(m[3]):02d}" if m else s


def main(xlsx, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    ws = openpyxl.load_workbook(xlsx, read_only=True)[SHEET]
    rows = [[norm(c) for c in r[:4]] for r in ws.iter_rows(min_row=2, values_only=True)]
    rows = [r for r in rows if r[1] and r[0] != "사건유형"]  # 쪽 넘김으로 반복된 헤더 제외

    with open(out / "events.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["event_id", "event_type", "event_name", "region", "case_count", "decision_date"])
        for i, (typ, name, cnt, date) in enumerate(rows, 1):
            m = PROVINCE.match(name)  # 시도로 시작하지 않는 사건은 region을 비워 둠
            w.writerow([f"E{i:03d}", typ, name, m[1] if m else "", cnt, iso_date(date)])

    # 보고서 본문을 붙여 넣는 템플릿: 한 행 = 300~800자 단락
    with open(out / "source_chunks.csv", "w", newline="", encoding="utf-8-sig") as f:
        csv.writer(f).writerow(
            ["chunk_id", "event_id", "doc_title", "page", "source_type", "text", "source_url"]
        )
    print(f"events: {len(rows)}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
