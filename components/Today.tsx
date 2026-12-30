"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Actions from "./Actions.tsx";
import { today } from "../lib/sun.ts";
import { addDays, dateText, daysBetween, seaRuns, since } from "../lib/view.ts";

type Item = { id: string; name: string; days: number[]; url: string; page: string };
const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

/** 첫 화면과 질문 화면. AI가 말한 곳을 오늘 갈 곳, 기다릴 곳, 기다려도 안 되는 곳으로 나눈다. days는 date부터 365일이다. */
export default function Today({ date, places, lead, source, children }: { date: string; places: Item[]; lead: string; source: React.ReactNode; children: React.ReactNode }) {
  const [now, setNow] = useState({ day: date, min: 0 });
  useEffect(() => { const t = new Date(Date.now() + 9 * 36e5); setNow({ day: today(), min: t.getUTCHours() * 60 + t.getUTCMinutes() }); }, []);
  const gap = daysBetween(date, now.day);
  // 모든 곳의 해가 지고 나면 내일 갈 곳을 보여 준다
  const late = places.every((p) => Math.abs(since(p.days, gap)[0]) < now.min) ? 1 : 0;
  const list = places.map((p) => { const days = since(p.days, gap + late); return { ...p, min: days[0], next: seaRuns(days)[0]?.start }; });
  const sea = list.filter((p) => p.next === 0), never = list.filter((p) => p.next === undefined);
  const wait = list.filter((p) => p.next).sort((a, b) => a.next! - b.next!);
  const row = (p: Item, text: string) => <li key={p.id}><Link prefetch={false} href={`/p/${p.id}`}><b>{p.name.replace(/(해수욕장|해변)$/, "")}</b><span>{text}</span></Link><a className="gr" href={p.url} aria-label={`GenRank.com의 ${p.name}`}>GenRank</a></li>;
  // 그날 해가 지는 시각까지 알아야 달력에 담는다. ahead는 date에서 며칠 뒤인지다.
  const act = (p: Item, ahead: number) => <Actions name={p.name.replace(/(해수욕장|해변)$/, "")} day={addDays(date, ahead)} time={hm(Math.abs(since(p.days, ahead)[0]))} page={p.page} />;
  return (
    <section className="today">
      <div className="sea">
        <p>{lead}</p>
        <h1>{late ? "내일" : "오늘"} 바다로<br />지는 곳</h1>
        {sea.length ? <ul>{sea.map((p) => row(p, hm(p.min)))}</ul> : <p>{late ? "내일" : "오늘"}은 한 곳도 없습니다.</p>}
        {sea.length > 0 && act(sea.find((p) => late || p.min >= now.min) ?? sea[0], gap + late)}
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
