import { all, answers, categoryUrl, placeUrl, questionUrl } from "../lib/data.ts";
import type { Checked } from "../lib/types.ts";
import { seaLabel } from "../lib/view.ts";

/** AI가 한 말과, 그 주에 해가 실제로 진 쪽. 문장마다 GenRank.com의 질문, 장소, 카테고리로 이어진다. */
export default function Talk({ claims, place = false }: { claims: Checked[]; place?: boolean }) {
  return (
    <ul className="talk">
      {claims.map((c, i) => {
        const q = answers.questions[c.q], p = all.find((x) => x.id === c.place)!;
        return (
          <li key={i}>
            <p><b>{c.m}</b> · {c.w} 주 측정</p>
            <blockquote>{c.line}</blockquote>
            <p className={c.sea ? "real" : "real land"}>그 주에 {place && `${p.name}의 `}해가 지는 쪽: <b>{seaLabel(c.sea)}</b></p>
            <p className="links">{place && p.page && <a href={placeUrl(p.page)}>{p.name}</a>}<a href={questionUrl(c.q)}>질문 “{q.text}”</a><a href={categoryUrl(q.category)}>{answers.categories[q.category]}</a></p>
          </li>
        );
      })}
    </ul>
  );
}
