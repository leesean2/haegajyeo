"use client";
import Link from "next/link";
import { useNow } from "./Today.tsx";
import { addDays, clock, dateText, daysBetween, nextRise, since } from "../lib/view.ts";

/** 첫 화면의 해돋이 명소. 12월과 1월 1일에는 새해 첫 해, 그 밖에는 다음 해돋이를 알린다. 네 곳 모두 일 년 내내 바다에서 뜬다. */
export default function Rise({ date, places }: { date: string; places: { id: string; name: string; days: number[]; strip: React.ReactNode }[] }) {
  const now = useNow(date);
  const gap = daysBetween(date, now.day);
  const ahead = nextRise(now, Math.max(...places.map((p) => Math.abs(since(p.days, gap)[0]))));
  const day = addDays(now.day, ahead), first = day.endsWith("01-01");
  const word = first ? dateText(day) : ahead ? "내일" : "오늘";
  return (
    <section>
      <h2>{first ? "새해 첫 해가 바다에서 뜨는 곳" : `${word} 바다에서 해 뜨는 곳`}</h2>
      <ul className="rows">
        {places.map((p) => (
          <li key={p.id}>
            {p.strip}
            <div>
              <Link prefetch={false} href={`/p/${p.id}`}>{p.name}</Link>
              <span>{word} {clock(Math.abs(since(p.days, gap + ahead)[0]))}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
