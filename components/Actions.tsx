"use client";
import { useState } from "react";
import { COPIED } from "../lib/notices.ts";
import { dateText, ics } from "../lib/view.ts";

/** 첫 화면에서 바로 하는 일: 그날 해넘이를 달력에 담고, 같이 갈 사람에게 보낸다. 달력 파일은 링크에 담겨 있어 스크립트 없이도 받는다. */
export default function Actions({ name, day, time, page }: { name: string; day: string; time: string; page: string }) {
  const [note, setNote] = useState("");
  const url = `${page}#d=${day.slice(5).replace("-", "")}`;
  const gone = new Date(`${day}T${time.padStart(5, "0")}:00+09:00`);
  const file = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics(`${name} 해넘이 (바다로)`, gone, url, gone))}`;

  async function send() {
    const text = `${name}, ${dateText(day)} ${time}에 해가 바다로 져요. ${url}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setNote(COPIED); }
    } catch {}
  }

  return (
    <div className="act">
      <p>{name} {dateText(day)} {time}</p>
      <a href={file} download="haegajyeo.ics">달력에 담기</a>
      <button onClick={send}>친구에게 보내기</button>
      <p role="status">{note}</p>
    </div>
  );
}
