import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { places, profile } from "../../../lib/data.ts";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => ["home", ...places.map((p) => p.id)].map((n) => ({ name: `${n}.png` }));

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const id = (await params).name.replace(/\.png$/, "");
  const p = places.find((x) => x.id === id);
  const font = await readFile(join(process.cwd(), "node_modules/pretendard/dist/public/static/Pretendard-Bold.otf"));
  // 그 장소의 실제 지평선(방위 225~315도)을 막대로 그린다.
  const line = profile(p?.id ?? places[0].id).slice(25, 116);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#e9a15c", color: "#14181c", fontFamily: "P" }}>
      <div style={{ display: "flex", flexDirection: "column", padding: 72 }}>
        <div style={{ fontSize: 76 }}>{p ? p.name : "해가 저기로 져요"}</div>
        <div style={{ fontSize: 36, marginTop: 18 }}>{p ? "해가 바다로 질까, 산 뒤로 질까?" : "AI가 말한 노을, 오늘도 바다로 질까?"}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-end", height: 200 }}>
          {line.map((q) => <div key={q.az} style={{ width: 1200 / line.length, height: q.km ? Math.min(200, 6 + q.deg * 13) : 0, background: "#14181c" }} />)}
        </div>
        <div style={{ height: 90, background: "#1c4a5e" }} />
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "P", data: font, weight: 700 }] },
  );
}
