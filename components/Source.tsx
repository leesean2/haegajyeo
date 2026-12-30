import { answers, questionUrl } from "../lib/data.ts";

/** 목록 바로 밑에 적는 출처. 질문과 측정 주를 함께 적는다. */
export default function Source({ question, etc = false }: { question: { slug: string; text: string }; etc?: boolean }) {
  return <>GenRank.com 질문 <a href={questionUrl(question.slug)}>“{question.text}”</a>{etc && " 등"}, <span className="week">{answers.weeks[0]} 주까지 측정</span></>;
}
