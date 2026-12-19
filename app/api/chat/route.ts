import { NextResponse } from "next/server";
import { handleChat } from "@/lib/answer";
import type { PersonaId } from "@/lib/cases";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { caseId?: string; persona?: PersonaId; question?: string; skipCoach?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ status: "error", message: "요청이 올바르지 않습니다." }, { status: 400 });
  }
  const result = await handleChat({
    caseId: String(body.caseId ?? ""),
    persona: body.persona as PersonaId,
    question: String(body.question ?? ""),
    skipCoach: Boolean(body.skipCoach),
  });
  return NextResponse.json(result, { status: result.status === "error" ? 400 : 200 });
}
