import type { Metadata } from "next";
import Link from "next/link";
import { hm } from "../lib/sun.ts";
import Viewer from "../components/Viewer.tsx";
import { all, answers, claimsOf, places, profile, ranked, rows } from "../lib/data.ts";
import { evening, morning, newYearDay, RISE, WHERE } from "../lib/view.ts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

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
        <p className="meta">AI 답 {answers.total}편 중 {answers.mentioned}편이 노을을 말했습니다. ({answers.weeks.at(-1)} ~ {answers.weeks[0]} 주 측정)</p>
        <ul className="rows">
          {ranked().map((p) => (
            <li key={p.id}>
              <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
              <span>12월엔 {WHERE[evening(`${year}-12-15`, p.lat, p.lon, profile(p.id)).kind]}, 6월엔 {WHERE[evening(`${year}-06-15`, p.lat, p.lon, profile(p.id)).kind]} · 노을 문장 {claimsOf(p.id).length}개</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>해돋이 명소의 새해 첫 해</h2>
        <ul className="rows">
          {all.filter((p) => p.rise).map((p) => {
            const m = morning(newYearDay(answers.at), p.lat, p.lon, profile(p.id));
            return (
              <li key={p.id}>
                <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
                <span>1월 1일 {hm(m.gone)}, {RISE[m.kind]}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
