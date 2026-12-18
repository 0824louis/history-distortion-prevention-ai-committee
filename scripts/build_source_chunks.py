"""선정 5개 사건의 결정서 쪽 텍스트를 RAG용 청크 CSV로 변환한다.

입력: 진실화해위원회 2022년 하반기 조사보고서 권별 쪽 텍스트 JSON (쪽당 1개 문자열 리스트)
출력: data/source_chunks.csv
사용: python -X utf8 scripts/build_source_chunks.py <json 폴더>
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_LEN = 700
MIN_LEN = 150

CASES = [
    ("C1", "제3권", "vol3", 65, 107),
    ("C2", "제3권", "vol3", 444, 532),
    ("C3", "제3권", "vol3", 254, 306),
    ("C4", "제3권", "vol3", 163, 217),
    ("C5", "제4권", "vol4", 314, 371),
    ("C6", "제3권", "vol3", 8, 64),
    ("C7", "제4권", "vol4", 507, 555),
    ("C8", "제3권", "vol3", 232, 253),
    ("C9", "제4권", "vol4", 556, 579),
]

HEADER = re.compile(r"^(2022년 하반기 조사보고서 \[제\d권\] \d+|2022\. 7\. 1\. ~ 2022\. 12\. 31\. \d+)\s*")


def split_text(text):
    text = HEADER.sub("", text.replace("\n", " "))
    text = re.sub(r"\s+", " ", text).strip()
    sentences = re.split(r"(?<=[.다요함음]\.)\s+|(?<=[”\"]\.)\s+", text)
    chunks, cur = [], ""
    for s in sentences:
        while len(s) > MAX_LEN:
            if cur:
                chunks.append(cur)
                cur = ""
            chunks.append(s[:MAX_LEN])
            s = s[MAX_LEN:]
        if len(cur) + len(s) + 1 > MAX_LEN and cur:
            chunks.append(cur)
            cur = s
        else:
            cur = f"{cur} {s}".strip()
    if cur:
        if chunks and len(cur) < MIN_LEN:
            chunks[-1] = f"{chunks[-1]} {cur}"
        else:
            chunks.append(cur)
    return chunks


def main(src_dir):
    src = Path(src_dir)
    pages = {vol: json.loads((src / f"{vol}.json").read_text(encoding="utf-8")) for vol in ("vol3", "vol4")}
    rows = []
    for case_id, vol_label, vol, first, last in CASES:
        for page in range(first, last + 1):
            for text in split_text(pages[vol][page - 1]):
                if len(text) < 40:
                    continue
                rows.append({
                    "chunk_id": f"{case_id}-{len(rows) + 1:05d}",
                    "case_id": case_id,
                    "doc_title": f"진실화해위원회 2022년 하반기 조사보고서 {vol_label}",
                    "page": page,
                    "source_type": "결정서",
                    "text": text,
                    "source_url": "",
                })
    out = ROOT / "data" / "source_chunks.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    print(f"{len(rows)} chunks -> {out}")


if __name__ == "__main__":
    main(sys.argv[1])
