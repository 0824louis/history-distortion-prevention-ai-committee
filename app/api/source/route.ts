import { NextResponse } from "next/server";
import { getSourcePage } from "@/lib/data";
import { reportLinks } from "@/lib/reports";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const chunkId = url.searchParams.get("chunk") ?? "";
  const pageParam = url.searchParams.get("page");
  const page = pageParam ? Number(pageParam) : undefined;
  if (!/^C\d+-\d+$/.test(chunkId) || (page !== undefined && !Number.isInteger(page))) {
    return NextResponse.json({ message: "요청이 올바르지 않습니다." }, { status: 400 });
  }
  const src = getSourcePage(chunkId, page);
  if (!src) return NextResponse.json({ message: "해당 쪽의 사료를 찾지 못했습니다." }, { status: 404 });
  return NextResponse.json({ ...src, ...reportLinks(src.docTitle, src.page) });
}
