"use client";

import { CASES } from "@/lib/cases";
import { CHINA_PATH, JAPAN_PATH, MAP_VIEW, PROVINCES, RUSSIA_PATH, project } from "@/lib/koreaMap";

// 기준점 (위도, 경도)
const AREA_LABELS = [
  { text: "중국", lat: 41.9, lon: 123.2 },
  { text: "러시아", lat: 43.2, lon: 131.3 },
  { text: "일본", lat: 34.9, lon: 132.6 },
];
const SEA_LABELS = [
  { text: "서해", lat: 36.3, lon: 122.7 },
  { text: "동해", lat: 39.4, lon: 131.4 },
  { text: "남해", lat: 32.9, lon: 129.4 },
];
const DOKDO = { lat: 37.24, lon: 131.87 };
const BAEKDU = { lat: 41.99, lon: 128.08 };
const JEJU = { lat: 33.38, lon: 126.55 };

export default function KoreaMap({ caseId, onSelect }: { caseId: string; onSelect: (id: string) => void }) {
  const current = CASES.find((c) => c.id === caseId)!;
  const cur = project(current.lat, current.lon);
  const labelRight = cur.x > MAP_VIEW.width / 2;
  const dokdo = project(DOKDO.lat, DOKDO.lon);
  const baekdu = project(BAEKDU.lat, BAEKDU.lon);
  const jeju = project(JEJU.lat, JEJU.lon);

  return (
    <figure className="map">
      <svg
        viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={`한반도와 주변 지역 백지도. 선택한 사건 위치: ${current.region}`}
      >
        <path d={CHINA_PATH} className="land foreign" />
        <path d={RUSSIA_PATH} className="land foreign" />
        <path d={JAPAN_PATH} className="land foreign" />
        {PROVINCES.map((p) => (
          <path key={p.id} d={p.d} className="land province" />
        ))}

        {SEA_LABELS.map((l) => {
          const p = project(l.lat, l.lon);
          return (
            <text key={l.text} x={p.x} y={p.y} textAnchor="middle" className="sea-label">
              {l.text}
            </text>
          );
        })}
        {AREA_LABELS.map((l) => {
          const p = project(l.lat, l.lon);
          return (
            <text key={l.text} x={p.x} y={p.y} textAnchor="middle" className="area-label">
              {l.text}
            </text>
          );
        })}

        {/* 독도: 동도·서도를 작은 섬으로 그린다(실제보다 약간 크게) */}
        <g className="place">
          <ellipse cx={dokdo.x} cy={dokdo.y} rx={5} ry={4} className="land province" />
          <ellipse cx={dokdo.x - 8} cy={dokdo.y + 3} rx={4} ry={3} className="land province" />
          <text x={dokdo.x} y={dokdo.y + 34} textAnchor="middle" className="place-label">
            독도
          </text>
        </g>

        <text x={baekdu.x} y={baekdu.y} textAnchor="middle" className="place-label">
          백두산
        </text>

        <text x={jeju.x} y={jeju.y + 52} textAnchor="middle" className="place-label">
          제주도
        </text>

        {CASES.filter((c) => c.id !== caseId).map((c) => {
          const p = project(c.lat, c.lon);
          return (
            <g key={c.id} className="dot" onClick={() => onSelect(c.id)}>
              <title>{c.name}</title>
              <circle cx={p.x} cy={p.y} r={18} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={7} />
            </g>
          );
        })}

        <g className="pin">
          <circle cx={cur.x} cy={cur.y} r={10} className="pulse" />
          <circle cx={cur.x} cy={cur.y} r={11} className="core" />
          <text
            x={cur.x + (labelRight ? 20 : -20)}
            y={cur.y + 9}
            textAnchor={labelRight ? "start" : "end"}
            className="pin-label"
          >
            {current.short}
          </text>
        </g>
      </svg>
      <figcaption>
        <b>📍 {current.region}</b>
        <small>읍·면 단위의 대략적인 위치입니다</small>
      </figcaption>
    </figure>
  );
}
