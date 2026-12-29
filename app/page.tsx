import type { Metadata } from "next";
import Link from "next/link";
import { hm } from "../lib/sun.ts";
import Viewer from "../components/Viewer.tsx";
import { all, answers, claimsOf, places, profile, ranked, rows } from "../lib/data.ts";
import { at, evening, morning, newYearDay, RISE, WHERE } from "../lib/view.ts";
import type { Point } from "../lib/terrain.ts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 해가 지거나 뜨는 쪽 80도의 수평선을 작게 그린다
function Strip({ profile, az, rise }: { profile: Point[]; az: number; rise?: boolean }) {
  const d = Array.from({ length: 81 }, (_, i) => { const p = at(profile, az + i - 40); return `L${i * 1.2} ${(34 - (p.km ? Math.max(p.deg, 0.25) : 0) * 4).toFixed(1)}`; }).join(" ");
  return (
    <svg width="96" height="46" viewBox="0 0 96 46" aria-hidden="true">
      <rect width="96" height="46" fill={rise ? "#b4668a" : "#d65f4f"} />
      <circle cx="48" cy="30" r="6" fill="#ffcf5c" />
      <path d={`M0 34 ${d} L96 46 L0 46Z`} fill="#171320" />
    </svg>
  );
}

export default function Home() {
  const top = ranked()[0];
  const year = answers.at.slice(0, 4);
  return (
    <>
      <Viewer
        spot={{ ...top, rows: rows(top.id) }} date={answers.at}
        titles={["AI가 노을 명소라던 그곳, 해가 정말 바다로 질까?", "새해 첫 해, 가려는 곳에서는 어디서 뜰까?"]}
        spots={<p className="crumb spots">해돋이 명소 {all.filter((p) => p.rise).map((p) => <Link key={p.id} prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>)}</p>}
      />
      <section>
        <h2>AI가 노을을 말한 {places.length}곳</h2>
        <p className="meta">AI 답 {answers.total}편 중 {answers.mentioned}편이 노을을 말했습니다. ({answers.weeks.at(-1)} ~ {answers.weeks[0]} 주 측정) 그림은 12월에 해가 지는 쪽의 수평선입니다.</p>
        <ul className="rows">
          {ranked().map((p) => {
            const dec = evening(`${year}-12-15`, p.lat, p.lon, profile(p.id));
            return (
              <li key={p.id}>
                <Strip profile={profile(p.id)} az={dec.az} />
                <div>
                  <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
                  <span>12월엔 {WHERE[dec.kind]}, 6월엔 {WHERE[evening(`${year}-06-15`, p.lat, p.lon, profile(p.id)).kind]} · 노을 문장 {claimsOf(p.id).length}개</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2>해돋이 명소의 새해 첫 해</h2>
        <ul className="rows">
          {all.filter((p) => p.rise).map((p) => {
            const m = morning(newYearDay(answers.at), p.lat, p.lon, profile(p.id));
            return (
              <li key={p.id}>
                <Strip profile={profile(p.id)} az={m.az} rise />
                <div>
                  <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
                  <span>1월 1일 {hm(m.gone)}, {RISE[m.kind]}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
