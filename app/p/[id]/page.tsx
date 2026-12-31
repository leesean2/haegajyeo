import type { Metadata } from "next";
import Link from "next/link";
import Talk from "../../../components/Talk.tsx";
import Viewer from "../../../components/Viewer.tsx";
import { all, answers, claimsOf, daysOf, places, placeUrl, rows, shareImage } from "../../../lib/data.ts";
import { seaText, tally } from "../../../lib/view.ts";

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
        <h2>{p.rise ? "해돋이 명소" : `AI가 노을 명소로 말한 곳에서 고른 ${places.length}곳`}</h2>
        <p className="chips">{others.map((x) => <Link key={x.id} prefetch={false} href={`/p/${x.id}`} aria-current={x.id === p.id ? "page" : undefined}>{x.name.replace(/(해수욕장|해변)$/, "")}</Link>)}</p>
      </section>
      {!p.rise && <section>
        <h2>AI가 말한 {p.name}의 노을</h2>
        {claims.length > 0 && <p className="finding">AI가 노을 명소로 {tally(claims.map((c) => c.sea))}</p>}
        <p className="meta links">{claims.length > 8 && `문장 ${claims.length}개 중 최근 8개입니다. `}{p.page && <a href={placeUrl(p.page)}>GenRank.com에서 {p.name} 보기</a>}</p>
        <Talk claims={claims.slice(0, 3)} />
        {claims.length > 3 && <details>
          <summary>AI 답 {Math.min(claims.length, 8) - 3}개 더 보기</summary>
          <Talk claims={claims.slice(3, 8)} />
        </details>}
        {!claims.length && <p className="meta">받아 둔 주에는 이곳의 노을을 말한 답이 없습니다.</p>}
      </section>}
    </>
  );
}
