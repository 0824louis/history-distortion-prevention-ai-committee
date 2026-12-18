"""한반도 팔도 백지도와 주변국(중국·러시아·일본) SVG 경로를 만들어 lib/koreaMap.ts 로 저장한다. (Natural Earth, 퍼블릭 도메인)

사용: python scripts/build_korea_map.py <ne_50m_admin_0_countries.geojson> <ne_10m_admin_1_states_provinces.geojson>
원본: https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
- 주변국: 50m 국경 (한반도 범위로 클리핑)
- 팔도: 10m 행정구역을 전통 팔도(함경·평안·황해·강원·경기·충청·전라·경상)로 합침. 제주는 전라도에 포함.
- 남북한 구분 없이 하나의 한반도로 그리기 위해 휴전선 틈을 메운다.
"""
import json
import math
import sys

from shapely.geometry import shape
from shapely.ops import unary_union

LON0, LON1 = 121.8, 133.4
LAT0, LAT1 = 32.4, 43.9
SCALE = 100.0  # 위도 1도 = 100 단위
KX = math.cos(math.radians(38))  # 경도 보정
M = 0.5  # 클리핑 여유(도)

FOREIGN = {"CHN": "china", "JPN": "japan", "RUS": "russia"}

# (id, 이름, 포함하는 Natural Earth 행정구역 이름)
PROVINCES = [
    ("hamgyeong", "함경도", ["Hamgyŏng-bukto", "Rasŏn", "Ryanggang", "Hamgyŏng-namdo"]),
    ("pyeongan", "평안도", ["P'yŏngan-bukto", "P'yŏngan-namdo", "P'yŏngyang", "Chagang-do"]),
    ("hwanghae", "황해도", ["Hwanghae-bukto", "Hwanghae-namdo"]),
    ("gangwon", "강원도", ["Gangwon", "Kangwŏn-do"]),
    ("gyeonggi", "경기도", ["Gyeonggi", "Seoul", "Incheon"]),
    ("chungcheong", "충청도", ["South Chungcheong", "North Chungcheong", "Daejeon", "Sejong"]),
    ("jeolla", "전라도", ["North Jeolla", "South Jeolla", "Gwangju", "Jeju"]),
    ("gyeongsang", "경상도", ["South Gyeongsang", "North Gyeongsang", "Busan", "Ulsan", "Daegu"]),
]
KOREA_A3 = ("KOR", "PRK")
MIN_ISLAND = 0.0008  # 제곱도. 이보다 작은 섬은 생략


def project(lon, lat):
    return (lon - LON0) * KX * SCALE, (LAT1 - lat) * SCALE


def ring_d(coords):
    pts = [project(x, y) for x, y in coords]
    return "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "Z"


def geom_d(geom, min_area=0.0):
    polys = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
    d = ""
    for p in polys:
        if p.area < min_area:
            continue
        d += ring_d(p.exterior.coords)
        for hole in p.interiors:
            d += ring_d(hole.coords)
    return d


def clip(ring, inside, cross):
    out = []
    for i, cur in enumerate(ring):
        prev = ring[i - 1]
        a, b = inside(prev), inside(cur)
        if a != b:
            out.append(cross(prev, cur))
        if b:
            out.append(cur)
    return out


def clip_rect(ring):
    x0, x1, y0, y1 = LON0 - M, LON1 + M, LAT0 - M, LAT1 + M

    def at_x(x):
        return lambda p, q: (x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]))

    def at_y(y):
        return lambda p, q: (p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]), y)

    for inside, cross in (
        (lambda p: p[0] >= x0, at_x(x0)),
        (lambda p: p[0] <= x1, at_x(x1)),
        (lambda p: p[1] >= y0, at_y(y0)),
        (lambda p: p[1] <= y1, at_y(y1)),
    ):
        if not ring:
            return []
        ring = clip(ring, inside, cross)
    return ring


def foreign_path(geo):
    polys = geo["coordinates"] if geo["type"] == "MultiPolygon" else [geo["coordinates"]]
    parts = []
    for poly in polys:
        ring = clip_rect([(x, y) for x, y in poly[0]])
        if len(ring) >= 3:
            parts.append(ring_d(ring))
    return "".join(parts)


def main(countries_src, admin1_src):
    out = {}
    for f in json.load(open(countries_src, encoding="utf8"))["features"]:
        a3 = f["properties"].get("ADM0_A3")
        if a3 in FOREIGN:
            out[FOREIGN[a3]] = foreign_path(f["geometry"])

    units = {}
    for f in json.load(open(admin1_src, encoding="utf8"))["features"]:
        p = f["properties"]
        if p.get("adm0_a3") in KOREA_A3:
            units[p["name"]] = shape(f["geometry"])

    provinces = []
    for pid, label, names in PROVINCES:
        missing = [n for n in names if n not in units]
        if missing:
            raise SystemExit(f"행정구역을 찾지 못함: {missing}")
        # 살짝 부풀려 휴전선·행정구역 사이 틈을 메운다
        geom = unary_union([units[n].buffer(0.02) for n in names]).simplify(0.01)
        mainland = max(geom.geoms, key=lambda g: g.area) if geom.geom_type == "MultiPolygon" else geom
        pt = mainland.representative_point()
        lx, ly = project(pt.x, pt.y)
        provinces.append(
            {"id": pid, "name": label, "d": geom_d(geom, MIN_ISLAND), "lx": round(lx, 1), "ly": round(ly, 1)}
        )

    w = (LON1 - LON0) * KX * SCALE
    h = (LAT1 - LAT0) * SCALE
    ts = (
        "// scripts/build_korea_map.py 로 생성한 한반도 팔도·주변국 백지도 (Natural Earth, 퍼블릭 도메인)\n"
        f"export const MAP_VIEW = {{ width: {w:.0f}, height: {h:.0f} }};\n"
        + "".join(f"export const {k.upper()}_PATH = {json.dumps(v)};\n" for k, v in out.items())
        + f"export const PROVINCES = {json.dumps(provinces, ensure_ascii=False)};\n"
        + "\nexport function project(lat: number, lon: number) {\n"
        f"  return {{ x: (lon - {LON0}) * {KX:.6f} * {SCALE}, y: ({LAT1} - lat) * {SCALE} }};\n"
        "}\n"
    )
    open("lib/koreaMap.ts", "w", encoding="utf8").write(ts)
    print("ok", len(ts), [(p["name"], len(p["d"])) for p in provinces])


main(sys.argv[1], sys.argv[2])
