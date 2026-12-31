import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { all, answers, asked, claims, daysOf, profile, topics } from "../../../lib/data.ts";
import { evening, morning, seaText, tally } from "../../../lib/view.ts";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => ["home", ...all.map((p) => p.id), ...asked.map((q) => `q-${q.slug}`), ...topics.map((t) => `c-${t.key}`)].map((n) => ({ name: `${n}.png` }));

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const id = (await params).name.replace(/\.png$/, "");
  const p = all.find((x) => x.id === id), q = asked.find((x) => `q-${x.slug}` === id), t = topics.find((x) => `c-${x.key}` === id), spot = p ?? all[0];
  const font = await readFile(join(process.cwd(), "node_modules/pretendard/dist/public/static/Pretendard-Bold.otf"));
  const [title, text] = p ? [p.name, seaText(daysOf(p), p.rise)]
    : [`${q ? `“${q.text}”` : t ? t.name : "해가 저기서 뜨고 져요"} (고른 곳만 셈)`, `AI가 노을 명소로 ${tally((q ?? t ?? { claims }).claims.map((c) => c.sea))}`];
  // 그 장소의 실제 지평선(해넘이는 방위 225~315도, 해돋이는 75~165도)과 자료를 받은 날 해가 닿는 자리를 그린다.
  const from = spot.rise ? 75 : 225, line = profile(spot.id).slice(from, from + 91);
  const x = (((spot.rise ? morning : evening)(answers.at, spot.lat, spot.lon, profile(spot.id)).az - from) / 91) * 1200;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", backgroundImage: "linear-gradient(#ee8a52, #ffb95f)", color: "#2a1420", fontFamily: "P" }}>
      <div style={{ display: "flex", flexDirection: "column", padding: "64px 72px 0" }}>
        <div style={{ fontSize: 40 }}>{title}</div>
        <div style={{ fontSize: 66, lineHeight: 1.25, marginTop: 14, wordBreak: "keep-all" }}>{text}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
        <div style={{ position: "absolute", left: x - 70, bottom: 20, width: 140, height: 140, borderRadius: 70, background: "#fff1c9" }} />
        <div style={{ display: "flex", alignItems: "flex-end", height: 150 }}>
          {line.map((r) => <div key={r.az} style={{ width: 1200 / line.length, height: r.km ? Math.min(150, 6 + r.deg * 13) : 0, background: "#14181c" }} />)}
        </div>
        <div style={{ height: 90, background: "#5e2430" }} />
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "P", data: font, weight: 700 }] },
  );
}
