"use client";

import { useEffect, useRef, useState } from "react";
import { CASES, PERSONAS, type PersonaId } from "@/lib/cases";
import type { ChatResponse, Evidence } from "@/lib/answer";
import KoreaMap from "./KoreaMap";

type Turn = { question: string; persona: PersonaId; res: ChatResponse };

const PERSONA_UI: Record<PersonaId, { icon: string; color: string; starters: string[] }> = {
  family: {
    icon: "/personas/family.png",
    color: "#b4536b",
    starters: ["희생되신 분들은 어떤 분들이었나요?", "왜 주민들이 희생되었다고 생각하시나요?"],
  },
  participant: {
    icon: "/personas/participant.png",
    color: "#4d6a5a",
    starters: ["이 사건에는 누가 관여했나요?", "희생자들은 어떻게 연행되었나요?"],
  },
  commander: {
    icon: "/personas/commander.png",
    color: "#3f4f8a",
    starters: ["이 사건의 가해 주체는 누구였나요?", "당시 어떤 지시가 있었나요?"],
  },
};

// 사건별로 실제 답이 나오는 것을 확인한 예시 질문만 쓴다(검증하지 않은 질문으로 바꾸지 말 것).
const STARTER_OVERRIDES: Partial<Record<string, Partial<Record<PersonaId, string[]>>>> = {
  C8: { participant: ["이 사건에는 누가 관여했나요?", "왜 민간인에게까지 피해가 이어졌나요?"] },
};

export default function Home() {
  const [caseId, setCaseId] = useState<string>(CASES[0].id);
  const [persona, setPersona] = useState<PersonaId>("family");
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const [openChunk, setOpenChunk] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, loading]);

  async function ask(q: string, skipCoach = false, as: PersonaId = persona) {
    if (!q.trim() || loading) return;
    setLoading(true);
    if (as !== persona) setPersona(as);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId, persona: as, question: q, skipCoach }),
      });
      const res: ChatResponse = await r.json();
      setTurns((t) => [...t, { question: q, persona: as, res }]);
      if (res.status !== "coach") setQuestion("");
    } catch {
      setTurns((t) => [...t, { question: q, persona: as, res: { status: "error", message: "서버에 연결하지 못했습니다." } }]);
    } finally {
      setLoading(false);
    }
  }

  const ui = PERSONA_UI[persona];
  const current = CASES.find((c) => c.id === caseId)!;

  return (
    <div className="app" style={{ ["--persona" as string]: ui.color }}>
      <header className="hero">
        <div className="hero-in">
          <h1>그날의 증언</h1>
          <p>역사 증언 인터뷰 에이전트 · 한국전쟁기 민간인 희생 사건 · 진실화해위원회 조사보고서에 있는 내용으로만 답합니다</p>
          <p className="disclaimer">
            <span aria-hidden>ⓘ</span>
            인터뷰 속 가상 인물의 답변은 사료를 바탕으로 재구성한 것이며, 실제 인물의 발언이 아닙니다.
          </p>
        </div>
      </header>

      <div className="shell">
        <section className="cases">
          <div className="group-title">
            <span>1</span> 한국전쟁 속 학살사건
          </div>
          <div className="cases-body">
            <div className="list">
              {[...CASES].sort((a, b) => a.name.localeCompare(b.name, "ko")).map((c) => (
                <button key={c.id} className={`pick ${c.id === caseId ? "sel" : ""}`} onClick={() => setCaseId(c.id)}>
                  <b>{c.name}</b>
                  <small>
                    {c.region} · {c.role}
                  </small>
                </button>
              ))}
            </div>
            <KoreaMap caseId={caseId} onSelect={setCaseId} />
          </div>
        </section>

        <aside className="side">
          <div className="notice">
            <b>내용 경고</b> 이 활동은 민간인 학살 피해를 다룹니다. 힘들면 언제든 멈추고 선생님께 말씀하세요. 개인정보(이름,
            학교)는 입력하지 마세요.
          </div>

<div className="group-title">
            <span>2</span> 인터뷰 대상
          </div>
          <div className="list">
            {(Object.keys(PERSONAS) as PersonaId[]).map((id) => (
              <button
                key={id}
                className={`pick persona ${id === persona ? "sel" : ""}`}
                style={{ ["--persona" as string]: PERSONA_UI[id].color }}
                onClick={() => setPersona(id)}
              >
                <span className="avatar sm"><img src={PERSONA_UI[id].icon} alt="" /></span>
                <span>
                  <b>{PERSONAS[id].label}</b>
                  <small>{PERSONAS[id].desc}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="panel">
          <div className="panel-head">
            <span className="avatar"><img src={ui.icon} alt="" /></span>
            <div>
              <b>{PERSONAS[persona].label}</b>
              <small>
                {current.name} · {current.report} {current.pages}쪽
              </small>
            </div>
          </div>

          <div className="messages">
            {turns.length === 0 && (
              <div className="empty">
                <div className="empty-icon"><img src={ui.icon} alt="" /></div>
                <b>{PERSONAS[persona].label}에게 질문해 보세요</b>
                <p>답변마다 근거가 된 사료가 함께 표시되고,<br />누르면 원문을 볼 수 있습니다.</p>
                <div className="chips">
                  {(STARTER_OVERRIDES[caseId]?.[persona] ?? ui.starters).map((s) => (
                    <button key={s} className="chip" onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className="turn">
                <div className="msg-q">{t.question}</div>
                <Reply turn={t} onForce={() => ask(t.question, true)} onAskOther={(to) => ask(t.question, false, to)} onOpen={setOpenChunk} />
              </div>
            ))}
            {loading && (
              <div className="msg-a typing" aria-label="사료를 찾는 중">
                <i />
                <i />
                <i />
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
          >
            <input
              type="text"
              value={question}
              maxLength={300}
              placeholder={`${PERSONAS[persona].label}에게 질문해 보세요`}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button className="send" disabled={loading || !question.trim()}>
              질문하기
            </button>
          </form>
        </section>
      </div>

      {openChunk && <SourceModal chunkId={openChunk} onClose={() => setOpenChunk(null)} />}
    </div>
  );
}

function Reply({
  turn,
  onForce,
  onAskOther,
  onOpen,
}: {
  turn: Turn;
  onForce: () => void;
  onAskOther: (to: PersonaId) => void;
  onOpen: (id: string) => void;
}) {
  const { res, persona } = turn;
  const ui = PERSONA_UI[persona];
  const who = PERSONAS[persona].label;

  if (res.status === "coach") {
    return (
      <div className="coach" role="alert">
        <div className="coach-title">⚠ 질문 코치</div>
        <div>{res.coach.reason}</div>
        <ul>
          {res.coach.tips?.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <button className="link" onClick={onForce}>
          그래도 이 질문으로 진행하기
        </button>
      </div>
    );
  }
  if (res.status === "error") return <div className="msg-a error">⚠ {res.message}</div>;

  const unknown = res.status === "unknown";
  return (
    <div className="reply">
      <span className="avatar sm" style={{ ["--persona" as string]: ui.color }}>
        <img src={ui.icon} alt="" />
      </span>
      <div className={`msg-a ${unknown ? "unknown" : ""}`}>
        <div className="who">
          {who}
          {res.status === "answer" && res.demo && <em>데모 모드</em>}
        </div>
        {unknown ? (
          <>
            <div className="text">{res.message}</div>
            <div className="guide">{res.upset ? "💬 질문 코치 · " : res.redirect ? "👉 " : "📚 다음으로 해 볼 일 · "}{res.guidance}</div>
            {res.redirect && (
              <button className="link" onClick={() => onAskOther(res.redirect!)}>
                '{PERSONAS[res.redirect].label}'에게 같은 질문 하기
              </button>
            )}
          </>
        ) : (
          <>
            <div className="text">{res.answer}</div>
            <Sources items={res.evidence} onOpen={onOpen} />
          </>
        )}
      </div>
    </div>
  );
}

function Sources({ items, onOpen }: { items: Evidence[]; onOpen: (id: string) => void }) {
  return (
    <div className="sources">
      <div className="sources-title">근거 사료 · 눌러서 원문 보기</div>
      {items.map((e) => (
        <button className="src" key={e.chunkId} onClick={() => onOpen(e.chunkId)}>
          <span className="src-tag">
            {e.docTitle.replace(/^.*(제\d+권).*$/, "$1")} · {e.page}쪽
          </span>
          <span className="src-ex">{e.excerpt}</span>
          <span className="src-go">원문 ›</span>
        </button>
      ))}
    </div>
  );
}

type SourcePage = {
  docTitle: string;
  page: number;
  minPage: number;
  maxPage: number;
  sourceType: string;
  chunks: { id: string; text: string }[];
  noticeUrl: string | null;
  pdfUrl: string | null;
  message?: string;
};

function SourceModal({ chunkId, onClose }: { chunkId: string; onClose: () => void }) {
  const [page, setPage] = useState<number | undefined>(undefined);
  const [data, setData] = useState<SourcePage | null>(null);
  const [error, setError] = useState("");
  const hl = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let alive = true;
    setError("");
    fetch(`/api/source?chunk=${encodeURIComponent(chunkId)}${page ? `&page=${page}` : ""}`)
      .then(async (r) => {
        const j = await r.json();
        if (!alive) return;
        if (!r.ok) setError(j.message ?? "사료를 불러오지 못했습니다.");
        else setData(j);
      })
      .catch(() => alive && setError("사료를 불러오지 못했습니다."));
    return () => {
      alive = false;
    };
  }, [chunkId, page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    hl.current?.scrollIntoView({ block: "center" });
  }, [data]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <small>{data?.docTitle ?? "사료 원문"}</small>
            <b>{data ? `${data.page}쪽 · ${data.sourceType}` : "불러오는 중…"}</b>
          </div>
          <button className="x" onClick={onClose} aria-label="닫기">
            ✕
          </button>
        </div>

        <div className="modal-body">
          {error && <p className="err">{error}</p>}
          {data?.chunks.map((c) => (
            <p key={c.id} ref={c.id === chunkId ? hl : undefined} className={c.id === chunkId ? "hl" : ""}>
              {c.text}
            </p>
          ))}
        </div>

        {data && (
          <div className="modal-foot">
            <div className="pager">
              <button disabled={data.page <= data.minPage} onClick={() => setPage(data.page - 1)}>
                ‹ 이전 쪽
              </button>
              <button disabled={data.page >= data.maxPage} onClick={() => setPage(data.page + 1)}>
                다음 쪽 ›
              </button>
            </div>
            <div className="ext">
              {data.pdfUrl && (
                <a href={data.pdfUrl} target="_blank" rel="noreferrer">
                  보고서 PDF {data.page}쪽 열기
                </a>
              )}
              {data.noticeUrl && (
                <a href={data.noticeUrl} target="_blank" rel="noreferrer">
                  진실화해위원회 공식 페이지
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
