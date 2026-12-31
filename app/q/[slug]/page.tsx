import type { Metadata } from "next";
import Link from "next/link";
import Source from "../../../components/Source.tsx";
import Talk from "../../../components/Talk.tsx";
import Today from "../../../components/Today.tsx";
import { answers, asked, categoryUrl, item, questionUrl, ranked, shareImage } from "../../../lib/data.ts";
import { tally } from "../../../lib/view.ts";

export const dynamicParams = false;
export const generateStaticParams = () => asked.map((q) => ({ slug: q.slug }));
type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => { const { slug } = await params; return asked.find((q) => q.slug === slug)!; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  return {
    title: `“${q.text}” AI가 말한 노을 명소, 오늘 해는 어디로 질까`,
    description: `“${q.text}”라고 물었을 때 AI가 노을 명소로 ${tally(q.claims.map((c) => c.sea))} 고른 곳만 센 숫자입니다.`,
    alternates: { canonical: `/q/${q.slug}/` },
    openGraph: shareImage(`q-${q.slug}`),
  };
}

/** 질문 하나. 그 답에서 노을 명소로 말한 곳만 모아 오늘 갈 곳과 기다릴 곳을 나눈다. */
export default async function Page({ params }: Props) {
  const q = await find(params);
  const places = ranked().filter((p) => q.claims.some((c) => c.place === p.id));
  return (
    <>
      <Today date={answers.at} places={places.map(item)} lead={`“${q.text}”에 AI가 노을 명소로 말한 곳에서 고른 ${places.length}곳 중`} source={<Source question={q} />}>
        <p className="finding">AI가 노을 명소로 {tally(q.claims.map((c) => c.sea))}</p>
        <p className="meta links">GenRank.com에서 보기<br /><a href={questionUrl(q.slug)}>질문 “{q.text}”</a><a href={categoryUrl(q.category)}>{answers.categories[q.category]}</a></p>
        <p className="meta links"><Link prefetch={false} href={`/c/${q.category}`}>{answers.categories[q.category]} 분류 전체 보기</Link></p>
      </Today>
      <section>
        <h2>이 질문에 AI가 한 노을 이야기</h2>
        {q.claims.length > 8 && <p className="meta">문장 {q.claims.length}개 중 최근 8개입니다.</p>}
        <Talk claims={q.claims.slice(0, 8)} place />
      </section>
      <section>
        <h2>다른 질문</h2>
        <ul className="rows">{asked.filter((x) => x !== q).map((x) => <li key={x.slug}><div><Link prefetch={false} href={`/q/${x.slug}`}>{x.text}</Link></div></li>)}</ul>
      </section>
    </>
  );
}
