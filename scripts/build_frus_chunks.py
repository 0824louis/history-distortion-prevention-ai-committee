"""FRUS(국사편찬위원회 한국사데이터베이스) XML에서 한국전쟁기 민간인 희생 맥락 문서를 골라 청크 CSV로 변환한다.

사용: python -X utf8 scripts/build_frus_chunks.py <frus xml 폴더>
출력: data/frus_chunks.csv
"""
import csv
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOLUMES = {
    "frus_005": "FRUS 1949, The Far East and Australasia, Vol. VII, Part 2",
    "frus_006": "FRUS 1950, Korea, Vol. VII",
    "frus_007": "FRUS 1951, Korea and China, Vol. VII, Part 1",
}
KEYWORDS = re.compile(
    r"massacre|atrocit|execut|summary justice|political prisoner|prisoners? (?:were|are|have been) (?:shot|killed)|"
    r"civilian (?:killing|casualt|death)|killing of civilian|police (?:brutal|terror)|bodo yon|guidance league|"
    r"mass (?:arrest|killing)|refugee|guerrilla|Cheju|Yosu|Taegu",
    re.I,
)
MAX_LEN = 800
MIN_HITS = 2


def text_of(el):
    return re.sub(r"\s+", " ", "".join(el.itertext())).strip()


def split_text(text):
    sents = re.split(r"(?<=[.!?])\s+", text)
    out, cur = [], ""
    for s in sents:
        while len(s) > MAX_LEN:
            if cur:
                out.append(cur)
                cur = ""
            out.append(s[:MAX_LEN])
            s = s[MAX_LEN:]
        if cur and len(cur) + len(s) + 1 > MAX_LEN:
            out.append(cur)
            cur = s
        else:
            cur = f"{cur} {s}".strip()
    if cur:
        out.append(cur)
    return out


def main(src_dir):
    src = Path(src_dir)
    rows = []
    docs = 0
    for vid, vtitle in VOLUMES.items():
        root = ET.parse(src / f"{vid}.xml").getroot()
        for lv in root.iter("level3"):
            title_el = lv.find("./front/biblioData/title/mainTitle")
            title = text_of(title_el) if title_el is not None else ""
            body = lv.find("text")
            if body is None:
                continue
            text = text_of(body)
            if len(KEYWORDS.findall(text)) < MIN_HITS:
                continue
            docs += 1
            for part in split_text(text):
                if len(part) < 60:
                    continue
                rows.append({
                    "chunk_id": f"CTX-{len(rows) + 1:05d}",
                    "case_id": "CTX",
                    "doc_title": f"{vtitle} / {title}"[:250],
                    "page": lv.get("id"),
                    "source_type": "FRUS(영문, 국제 정세)",
                    "text": part,
                    "source_url": "",
                })
    out = ROOT / "data" / "frus_chunks.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    print(f"{docs} docs, {len(rows)} chunks -> {out}")


if __name__ == "__main__":
    main(sys.argv[1])
