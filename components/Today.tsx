"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Actions from "./Actions.tsx";
import { today } from "../lib/sun.ts";
import { addDays, clock, dateText, daysBetween, short, since, split } from "../lib/view.ts";

type Item = { id: string; name: string; days: number[]; url: string; page: string };

/** 화면을 연 날과 시각(KST 0시부터 센 분). 서버가 만든 HTML에는 자료를 받은 날이 들어 있다. */
export function useNow(date: string) {
  const [now, setNow] = useState({ day: date, min: 0 });
  useEffect(() => {
    const read = () => { const t = new Date(Date.now() + 9 * 36e5); setNow({ day: today(), min: t.getUTCHours() * 60 + t.getUTCMinutes() }); };
    read();
    // 휴대폰에서 열어 둔 탭을 다음 날 다시 보면 날이 바뀌어 있다
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);
  return now;
}

/** 첫 화면과 질문 화면. AI가 말한 곳을 오늘 갈 곳, 기다릴 곳, 기다려도 안 되는 곳으로 나눈다. days는 date부터 365일이다. */
export default function Today({ date, places, lead, source, title: Title = "h1", children }: { title?: "h1" | "h2"; date: string; places: Item[]; lead: string; source: React.ReactNode; children: React.ReactNode }) {
  const now = useNow(date);
  const gap = daysBetween(date, now.day);
  const { late, sea, wait, never } = split(places, gap, now.min);
  const next = sea.find((p) => late || p.min >= now.min);
  const row = (p: Item, text: string) => <li key={p.id}><Link prefetch={false} href={`/p/${p.id}`}><b>{short(p.name)}</b><span>{text}</span></Link><a className="gr" href={p.url} aria-label={`GenRank.com의 ${p.name}`}>GenRank</a></li>;
  // 그날 해가 지는 시각까지 알아야 달력에 담는다. ahead는 date에서 며칠 뒤인지다.
  const act = (p: Item, ahead: number) => <Actions name={short(p.name)} day={addDays(date, ahead)} time={clock(Math.abs(since(p.days, ahead)[0]))} page={p.page} />;
  return (
    <section className="today">
      <div className="sea">
        <p>{lead}</p>
        <Title>{late ? "내일" : "오늘"} 바다로<br />지는 곳</Title>
        {sea.length ? <ul>{sea.map((p) => row(p, clock(p.min)))}</ul> : <p>{late ? "내일" : "오늘"}은 한 곳도 없습니다.</p>}
        {next && act(next, gap + late)}
        <p className="source">{source}</p>
      </div>
      {wait.length > 0 && <div className="wait">
        <h2>기다리면<br />바다로 지는 곳</h2>
        <ul>{wait.map((p) => row(p, dateText(addDays(now.day, late + p.next!))))}</ul>
        {act(wait[0], gap + late + wait[0].next!)}
      </div>}
      {never.length > 0 && <div className="never">
        <h2>기다려도<br />땅 뒤로 지는 곳</h2>
        <ul>{never.map((p) => row(p, "일 년 내내"))}</ul>
      </div>}
      <div className="end">{children}</div>
    </section>
  );
}
