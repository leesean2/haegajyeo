import type { Metadata } from "next";
import Link from "next/link";
import Fall from "../components/Fall.tsx";
import Finding from "../components/Finding.tsx";
import Source from "../components/Source.tsx";
import Today from "../components/Today.tsx";
import Viewer from "../components/Viewer.tsx";
import { all, answers, asked, categoryUrl, claims, claimsOf, item, placeUrl, profile, questionUrl, ranked, rows, topics } from "../lib/data.ts";
import { hm } from "../lib/sun.ts";
import type { Point } from "../lib/terrain.ts";
import { at, morning, newYearDay, RISE, seaLabel, tally, west } from "../lib/view.ts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 해가 뜨는 쪽 80도의 수평선을 작게 그린다
function Strip({ profile, az }: { profile: Point[]; az: number }) {
  const d = Array.from({ length: 81 }, (_, i) => { const p = at(profile, az + i - 40); return `L${i * 1.2} ${(34 - (p.km ? Math.max(p.deg, 0.25) : 0) * 4).toFixed(1)}`; }).join(" ");
  return (
    <svg width="96" height="46" viewBox="0 0 96 46" aria-hidden="true">
      {/* 땅은 칠하지 않고 하늘을 오려 비운다. 삼성 인터넷의 어두운 화면은 칠한 땅을 밝게 뒤집는다. */}
      <g style={{ clipPath: `path("M0 0 ${d} L96 0Z")` }}>
        <rect width="96" height="46" fill="#b4668a" />
        <circle cx="48" cy="30" r="6" fill="#ffcf5c" />
      </g>
    </svg>
  );
}

export default function Home() {
  const week = claims.filter((c) => c.w === answers.weeks[0]);
  // 두 화면에 같은 목록을 넘겨야 자료가 HTML에 한 번만 담긴다
  const list = ranked().map((p) => ({ ...item(p), lat: p.lat, lon: p.lon, count: claimsOf(p.id).length, land: west(rows(p.id)) }));
  return (
    <>
      <Fall date={answers.at} places={list} source={<Source question={asked[0]} etc />} />
      <Today title="h2" date={answers.at} places={list} lead={`AI가 노을 명소로 말한 ${ranked().length}곳 중`} source={<Source question={asked[0]} etc />}>
        <Finding />
        {week.length > 0 && <>
          <details>
          <summary>이번 주 AI가 노을 명소로 말한 곳 {week.length}건 ({week[0].w} 주 측정)</summary>
          <p className="meta">{week[0].w} 주 측정. {tally(week.map((c) => c.sea))}</p>
          <ul className="heard">
            {week.map((c, i) => { const p = all.find((x) => x.id === c.place)!; return (
              <li key={i} className={c.sea ? undefined : "land"}>
                <a href={placeUrl(p.page!)}>{p.name}</a><b>{seaLabel(c.sea)}</b>
                <span>{c.m}, <a href={questionUrl(c.q)}>“{answers.questions[c.q].text}”</a></span>
              </li>
            ); })}
          </ul>
          </details>
        </>}
      </Today>
      <Viewer date={answers.at} />
      <section>
        <h2>해돋이 명소의 새해 첫 해</h2>
        <ul className="rows">
          {all.filter((p) => p.rise).map((p) => {
            const m = morning(newYearDay(answers.at), p.lat, p.lon, profile(p.id));
            return (
              <li key={p.id}>
                <Strip profile={profile(p.id)} az={m.az} />
                <div>
                  <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
                  <span>1월 1일 {hm(m.gone)}, {RISE[m.kind]}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <details>
        <summary><h2>AI에게 이렇게 물었습니다</h2> (질문 {asked.length}개)</summary>
        <ul className="rows">
          {asked.map((q) => <li key={q.slug}><div><Link prefetch={false} href={`/q/${q.slug}`}>{q.text}</Link><span>노을 명소로 {tally(q.claims.map((c) => c.sea))}</span><p className="links"><a href={questionUrl(q.slug)}>GenRank.com 질문 보기</a><a href={categoryUrl(q.category)}>{answers.categories[q.category]}</a></p></div></li>)}
        </ul>
        </details>
      </section>
      <section>
        <details>
        <summary><h2>분류별 노을 명소</h2> (분류 {topics.length}개)</summary>
        <ul className="rows">
          {topics.map((t) => <li key={t.key}><div><Link prefetch={false} href={`/c/${t.key}`}>{t.name}</Link><span>노을 명소로 {tally(t.claims.map((c) => c.sea))}</span><p className="links"><a href={categoryUrl(t.key)}>GenRank.com에서 {t.name} 보기</a></p></div></li>)}
        </ul>
        </details>
      </section>
    </>
  );
}
