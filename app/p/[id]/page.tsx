import type { Metadata } from "next";
import Link from "next/link";
import Finding from "../../../components/Finding.tsx";
import Viewer from "../../../components/Viewer.tsx";
import { all, answers, categoryUrl, claimsOf, daysOf, places, placeUrl, questionUrl, rows, shareImage } from "../../../lib/data.ts";
import { seaText } from "../../../lib/view.ts";

export const dynamicParams = false;
export const generateStaticParams = () => all.map((p) => ({ id: p.id }));
type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => { const { id } = await params; return all.find((p) => p.id === id)!; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return {
    title: p.rise ? `${p.name} 해돋이, 해는 어디서 뜰까` : `${p.name} 노을, 해는 어디로 질까`,
    description: `${p.name}. ${seaText(daysOf(p), p.rise)}`,
    alternates: { canonical: `/p/${p.id}/` },
    openGraph: shareImage(p.id),
  };
}

export default async function Page({ params }: Props) {
  const p = await find(params);
  const claims = claimsOf(p.id);
  const others = p.rise ? all.filter((x) => x.rise) : places;
  return (
    <>
      <Viewer key={p.id} spot={{ ...p, rows: rows(p.id) }} date={answers.at} />
      <section>
        <h2>{p.rise ? "해돋이 명소" : `AI가 노을 명소로 말한 ${places.length}곳`}</h2>
        <p className="chips">{others.map((x) => <Link key={x.id} prefetch={false} href={`/p/${x.id}`} aria-current={x.id === p.id ? "page" : undefined}>{x.name.replace(/(해수욕장|해변)$/, "")}</Link>)}</p>
        {!p.rise && <Finding />}
      </section>
      {!p.rise && <section>
        <h2>AI가 말한 {p.name}의 노을</h2>
        <p className="meta links">{claims.length > 8 && `문장 ${claims.length}개 중 최근 8개입니다. `}{p.page && <a href={placeUrl(p.page)}>GenRank.com에서 {p.name} 보기</a>}</p>
        <ul className="talk">
          {claims.slice(0, 8).map((c, i) => {
            const q = answers.questions[c.q];
            return (
              <li key={i}>
                <p><b>{c.m}</b> · {c.w} 주 측정</p>
                <blockquote>{c.line}</blockquote>
                <p className="links"><a href={questionUrl(c.q)}>질문 “{q.text}”</a> <a href={categoryUrl(q.category)}>{answers.categories[q.category]}</a></p>
              </li>
            );
          })}
        </ul>
        {!claims.length && <p className="meta">받아 둔 주에는 이곳의 노을을 말한 답이 없습니다.</p>}
      </section>}
    </>
  );
}
