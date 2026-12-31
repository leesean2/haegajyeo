import { answers, categoryUrl, claims, daysOf, places } from "../lib/data.ts";
import { finding, tally } from "../lib/view.ts";

/** AI 답과 지형 계산을 견주어 찾은 사실과 그 출처 */
export default function Finding() {
  return (
    <>
      <p className="finding">AI가 노을 명소로 {tally(claims.map((c) => c.sea))}</p>
      <p className="meta">
        AI가 말한 모든 곳이 아니라, 고른 {places.length}곳만 센 숫자입니다. AI 답 {answers.total}편 중 {answers.mentioned}편이 노을을 말했{answers.seasonal ? "습니다." : "지만, 해 지는 방향이 철마다 달라진다고 알려 준 답은 없습니다."} 이 {places.length}곳 가운데 {finding(places.filter((p) => daysOf(p).every((d) => d > 0)).length, places.length)} <span className="week">{answers.weeks.at(-1)} ~ {answers.weeks[0]} 주 측정.</span>
      </p>
      <p className="meta links">GenRank.com에서 보기<br />{Object.entries(answers.categories).map(([key, name]) => <a key={key} href={categoryUrl(key)}>{name}</a>)}</p>
    </>
  );
}
