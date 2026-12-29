import type { Metadata } from "next";
import Link from "next/link";
import Viewer from "../../../components/Viewer.tsx";
import { all, answers, claimsOf, profile, questionUrl, rows, shareImage } from "../../../lib/data.ts";
import { months, seaText } from "../../../lib/view.ts";

export const dynamicParams = false;
export const generateStaticParams = () => all.map((p) => ({ id: p.id }));
type Props = { params: Promise<{ id: string }> };
const find = async (params: Props["params"]) => { const { id } = await params; return all.find((p) => p.id === id)!; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return {
    title: p.rise ? `${p.name} 해돋이, 해는 어디서 뜰까` : `${p.name} 노을, 해는 어디로 질까`,
    description: `${p.name}. ${seaText(months(+answers.at.slice(0, 4), p.lat, p.lon, profile(p.id), p.rise), p.rise)}`,
    alternates: { canonical: `/p/${p.id}/` },
    openGraph: shareImage(p.id),
  };
}

export default async function Page({ params }: Props) {
  const p = await find(params);
  const claims = claimsOf(p.id);
  return (
    <>
      <p className="crumb"><Link prefetch={false} href="/">장소 모두 보기</Link></p>
      <Viewer key={p.id} spot={{ ...p, rows: rows(p.id) }} date={answers.at} titles={[`${p.name}, 해는 어디로 질까?`, `${p.name}, 해는 어디서 뜰까?`]} />
      {!p.rise && <section>
        <h2>AI가 말한 {p.name}의 노을</h2>
        {claims.length > 8 && <p className="meta">문장 {claims.length}개 중 최근 8개입니다.</p>}
        <ul className="talk">
          {claims.slice(0, 8).map((c, i) => (
            <li key={i}>
              <p><b>{c.m}</b> · {c.w} 주 측정</p>
              <blockquote>{c.line}</blockquote>
              <a href={questionUrl(c.q)}>GenRank에서 “{answers.questions[c.q]}” 답 보기</a>
            </li>
          ))}
        </ul>
        {!claims.length && <p className="meta">받아 둔 주에는 이곳의 노을을 말한 답이 없습니다.</p>}
      </section>}
    </>
  );
}
