import { answers, questionUrl } from "../lib/data.ts";

/** 목록 바로 밑에 적는 출처. 질문과 측정 주, 갱신하는 날을 함께 적는다.
 *  새 주 측정은 .github/workflows/sync.yml이 매주 화요일 10시(KST)에 scripts/sync.ts를 실행해 받고, 다시 배포한다. */
export default function Source({ question, etc = false }: { question: { slug: string; text: string }; etc?: boolean }) {
  return <>GenRank.com 질문 <a href={questionUrl(question.slug)}>“{question.text}”</a>{etc && " 등"}, <span className="week">{answers.weeks[0]} 주까지 측정</span>, <span className="week">매주 화요일 갱신</span></>;
}
