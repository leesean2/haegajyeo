"use client";
import { useState } from "react";
import { COPIED } from "../lib/notices.ts";
import { dateText, plan } from "../lib/view.ts";

/** 보내기 창을 연다. 없는 브라우저에서는 글을 복사하고, 화면에 알릴 말을 돌려준다. */
export async function share(text: string) {
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); return COPIED; }
  } catch {}
  return "";
}

/** 첫 화면에서 바로 하는 일: 그날 해넘이를 달력에 담고, 같이 갈 사람에게 보낸다. 달력 파일은 링크에 담겨 있어 스크립트 없이도 받는다. */
export default function Actions({ name, day, time, page }: { name: string; day: string; time: string; page: string }) {
  const [note, setNote] = useState("");
  const { file, text } = plan(name, day, time, page);
  return (
    <div className="act">
      <p>{name} {dateText(day)} {time}</p>
      <a href={file} download="haegajyeo.ics">달력에 담기</a>
      <button onClick={async () => setNote(await share(text))}>친구에게 보내기</button>
      <p role="status">{note}</p>
    </div>
  );
}
