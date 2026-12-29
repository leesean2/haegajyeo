import type { Metadata } from "next";
import Link from "next/link";
import Viewer from "../components/Viewer.tsx";
import { answers, claimsOf, places, profile, ranked, rows } from "../lib/data.ts";
import { evening, WHERE } from "../lib/view.ts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const top = ranked()[0];
  const year = answers.at.slice(0, 4);
  return (
    <>
      <h1>AI가 노을 명소라던 그곳, 해가 정말 바다로 질까?</h1>
      <Viewer spot={{ ...top, rows: rows(top.id) }} date={answers.at} />
      <section>
        <h2>AI가 노을을 말한 {places.length}곳</h2>
        <p className="meta">AI 답 {answers.total}편 중 {answers.mentioned}편이 노을을 말했고, 계절까지 말한 것은 {answers.seasoned}편입니다. ({answers.weeks.at(-1)} ~ {answers.weeks[0]} 주 측정)</p>
        <ul className="rows">
          {ranked().map((p) => (
            <li key={p.id}>
              <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
              <span>12월엔 {WHERE[evening(`${year}-12-15`, p.lat, p.lon, profile(p.id)).kind]}, 6월엔 {WHERE[evening(`${year}-06-15`, p.lat, p.lon, profile(p.id)).kind]} · 노을 문장 {claimsOf(p.id).length}개</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
