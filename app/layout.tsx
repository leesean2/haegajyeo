import { readFileSync } from "node:fs";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { answers, shareImage, SITE } from "../lib/data.ts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "해가 저기서 뜨고 져요: AI가 말한 노을 명소, 오늘 바다로 질까", template: "%s | 해가 저기서 뜨고 져요" },
  description: "AI가 노을 명소로 말한 곳 가운데 오늘 해가 정말 바다로 지는 곳은 어디인지, 아니면 언제 가야 하는지 알려 줍니다. 해돋이 명소의 해 뜨는 때도 봅니다.",
  openGraph: shareImage("home"),
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#14181c" };

// 글꼴 목록을 뺀 화면 스타일은 첫 HTML에 넣는다. 통신이 느린 바닷가에서도 스타일 파일을 기다리지 않고 바로 그린다.
const css = ["globals", "home"].map((name) => readFileSync(`app/${name}.css`, "utf8")).join("");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {process.env.NODE_ENV === "production" && <>
          <meta httpEquiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://s3.amazonaws.com https://nominatim.openstreetmap.org; object-src 'none'; base-uri 'self'; form-action 'self'" />
          <meta name="referrer" content="strict-origin-when-cross-origin" />
        </>}
      </head>
      <body>
        <header><Link prefetch={false} href="/">해가 저기서 뜨고 져요</Link></header>
        {answers.failed && <p className="warn">{answers.failed}에 AI 답을 새로 받지 못해 지난 자료를 보여 줍니다.</p>}
        <main>{children}</main>
        <footer>
          <p>AI 답 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>. 지형: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a>(Mapzen, AWS). 좌표: © OpenStreetMap 기여자.</p>
          <p>해의 위치는 계산값입니다. 작은 바위, 건물, 나무, 구름은 반영되지 않습니다. 내 위치는 저장하지 않고, 누르면 주변 높이 그림만 AWS에서 받습니다. 장소를 검색하면 검색어가 OpenStreetMap에 전달되고, 고른 장소와 가기로 한 날은 이 기기에만 저장합니다.</p>
        </footer>
      </body>
    </html>
  );
}
