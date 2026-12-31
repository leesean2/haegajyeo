import type { Metadata } from "next";
import Link from "next/link";
import Source from "../../../components/Source.tsx";
import Talk from "../../../components/Talk.tsx";
import Today from "../../../components/Today.tsx";
import { answers, categoryUrl, item, questionUrl, ranked, shareImage, topics } from "../../../lib/data.ts";
import { tally } from "../../../lib/view.ts";

export const dynamicParams = false;
export const generateStaticParams = () => topics.map((t) => ({ key: t.key }));
type Props = { params: Promise<{ key: string }> };
const find = async (params: Props["params"]) => { const { key } = await params; return topics.find((t) => t.key === key)!; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await find(params);
  return {
    title: `${t.name}: AI가 말한 노을 명소, 오늘 해는 어디로 질까`,
    description: `${t.name} 질문에 AI가 노을 명소로 ${tally(t.claims.map((c) => c.sea))} 고른 곳만 센 숫자입니다.`,
    alternates: { canonical: `/c/${t.key}/` },
    openGraph: shareImage(`c-${t.key}`),
  };
}

/** 카테고리 하나. 그 분류의 질문에 AI가 노을 명소로 말한 곳만 모은다. */
export default async function Page({ params }: Props) {
  const t = await find(params);
  const places = ranked().filter((p) => t.claims.some((c) => c.place === p.id));
  return (
    <>
      <Today date={answers.at} places={places.map(item)} lead={`${t.name} 질문에 AI가 노을 명소로 말한 곳에서 고른 ${places.length}곳 중`} source={<Source question={t.questions[0]} etc={t.questions.length > 1} />}>
        <p className="finding">AI가 노을 명소로 {tally(t.claims.map((c) => c.sea))}</p>
        <p className="meta links">GenRank.com에서 보기<br /><a href={categoryUrl(t.key)}>{t.name}</a>{t.questions.map((q) => <a key={q.slug} href={questionUrl(q.slug)}>질문 “{q.text}”</a>)}</p>
      </Today>
      <section>
        <h2>{t.name} 질문에 AI가 한 노을 이야기</h2>
        {t.claims.length > 8 && <p className="meta">문장 {t.claims.length}개 중 최근 8개입니다.</p>}
        <Talk claims={t.claims.slice(0, 8)} place />
      </section>
      <section>
        <h2>질문별로 보기</h2>
        <ul className="rows">{t.questions.map((q) => <li key={q.slug}><div><Link prefetch={false} href={`/q/${q.slug}`}>{q.text}</Link></div></li>)}</ul>
      </section>
      {topics.length > 1 && <section>
        <h2>다른 분류</h2>
        <p className="chips">{topics.filter((x) => x !== t).map((x) => <Link key={x.key} prefetch={false} href={`/c/${x.key}`}>{x.name}</Link>)}</p>
      </section>}
    </>
  );
}
