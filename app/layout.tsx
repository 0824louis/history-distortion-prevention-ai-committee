import type { ReactNode } from "react";
import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const sans = Noto_Sans_KR({ weight: ["400", "500", "700"], display: "swap", variable: "--font-sans", preload: false });
const serif = Noto_Serif_KR({ weight: ["600", "700"], display: "swap", variable: "--font-serif", preload: false });

export const metadata = {
  title: "그날의 증언 · 역사 증언 인터뷰 에이전트",
  description: "사료 기반 재구성 인터뷰 — 한국전쟁 민간인 희생 사건 탐구",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
