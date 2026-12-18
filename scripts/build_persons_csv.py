"""국편위 한국근현대인물자료 CSV에서 책임자(상급 지휘 체계) 인물 카드 후보를 추려 CSV로 저장한다.

사용: python -X utf8 scripts/build_persons_csv.py <인물자료 csv 폴더>
출력: data/persons_commanders.csv (동명이인 가능성이 있으므로 person_id를 사람이 확인할 것)
"""
import csv
import glob
import re
import sys
from pathlib import Path

csv.field_size_limit(10**9)
ROOT = Path(__file__).resolve().parent.parent
# 동명이인이 많아 level_id를 직접 확인해 지정했다. 김창룡(특무대장)은 이 DB에 해당 인물이 없다.
PERSON_IDS = [
    "im_101_50374",  # 이승만
    "im_107_01057",  # 신성모 (국방장관)
    "im_109_01623",  # 조병옥 (내무장관·치안)
    "im_101_03811",  # 김태선 (치안국장·서울시경)
    "im_110_00080",  # 채병덕 (육군참모총장)
    "im_109_01159",  # 정일권 (육군참모총장)
    "im_106_01553",  # 백선엽
    "im_110_00245",  # 최덕신 (11사단장)
    "im_108_02636",  # 이범석 (국무총리·국방)
]
KEEP = ["level_id", "main_title", "name_chi", "birthday", "death", "job", "career", "estimation"]


def main(src_dir):
    path = glob.glob(str(Path(src_dir) / "*.csv"))[0]
    rows = []
    with open(path, encoding="utf-8-sig", newline="") as fh:
        for rec in csv.DictReader(fh):
            if rec["level_id"] not in PERSON_IDS:
                continue
            rows.append({"person_id": rec["level_id"], **{k: re.sub(r"\s+", " ", rec[k]).strip() for k in KEEP[1:]}})
    out = ROOT / "data" / "persons_commanders.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print(r["person_id"], r["main_title"], r["birthday"][:20], "|", r["job"][:50], "|", len(r["career"]))
    print(len(rows), "->", out)


if __name__ == "__main__":
    main(sys.argv[1])
