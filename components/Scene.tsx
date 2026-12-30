"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { toHash, type Found } from "../lib/find.ts";
import { ease, heading, hm, position, today, trueNorth } from "../lib/sun.ts";
import type { Point } from "../lib/terrain.ts";
import { COMPASS_DENIED, COMPASS_SILENT, COPIED } from "../lib/notices.ts";
import { addDays, at, dateText, dayFrom, daysBetween, evening, frame, headline, ics, morning, newYearDay, points, RISE, seaRuns, seaText, since, upcoming, WHERE, year } from "../lib/view.ts";

// 넓은 화면은 더 넓은 방위를 담는다. 그대로 두면 땅이 지나치게 커진다.
const spanOf = (width: number) => (width >= 900 ? 110 : 50);
const TALL = 3, HORIZON = 0.68; // 세로를 키우는 최대 배수, 수평선 위치
// 하늘(위에서 아래), 바다, 땅(가까운 것부터)
const DUSK = { sky: ["#231f47", "#6b3a6e", "#d65f4f", "#ffb45e"], sea: "#a0495a", sun: "#ffcf5c", land: ["#171320", "#512c47", "#8a4258"] };
const DAWN = { sky: ["#141a3a", "#3f3d74", "#b4668a", "#f7b28a"], sea: "#7a5a80", sun: "#ffd9a0", land: ["#171320", "#3d2f55", "#6d4a72"] };
const COMPASS = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
// 크기가 같을 때 버퍼를 새로 만들면 프레임이 밀린다
const fit = (c: HTMLCanvasElement) => {
  const x = c.getContext("2d")!, r = devicePixelRatio || 1, w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  x.setTransform(r, 0, 0, r, 0, 0);
  return x;
};
const dir = (az: number) => COMPASS[Math.round(az / 45) % 8];

export type Spot = { id: string; name: string; lat: number; lon: number; rows: number[][]; rise?: boolean; picked?: Found };

/** 한 장소. 1년 띠에서 날을 고르면 그날의 수평선을 그린다. */
export default function Scene({ spot, date, title: Title = "h1", children }: { spot: Spot; date: string; title?: "h1" | "h2"; children?: React.ReactNode }) {
  const [now, setNow] = useState(date);
  const [clock, setClock] = useState(0); // 화면을 연 시각. 0은 아직 모름
  const [pick, setPick] = useState<string | null>(null);
  const [rise, setRise] = useState(!!spot.rise);
  const [look, setLook] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState("");
  const [skyNote, setSkyNote] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const words_ = useRef<HTMLDivElement>(null);
  const off = useRef<() => void>(() => {});
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const t = today(), h = new URLSearchParams(location.hash.slice(1));
    setNow(t);
    setClock(Date.now());
    if (h.has("rise")) setRise(true);
    if (h.has("set")) setRise(false);
    setPick(dayFrom(h.get("d"), t));
    const size = () => setWidth(innerWidth);
    size();
    addEventListener("resize", size);
    const tick = setInterval(() => { setNow(today()); setClock(Date.now()); }, 30_000); // 해가 조금씩 내려간다
    return () => { removeEventListener("resize", size); clearInterval(tick); off.current(); };
  }, []);
  useEffect(() => { stop(); setLook(null); setNote(""); setSkyNote(""); }, [spot]);

  const sky = rise ? morning : evening;
  // 해가 이미 지거나 뜬 뒤에 열면 내일 것을 보여 준다
  const soon = useMemo(() => upcoming(now, clock, (d) => sky(d, spot.lat, spot.lon, points(spot.rows)).gone), [now, clock, spot, sky]);
  // 연말에는 새해 첫 해를 먼저 보여 준다
  const newYear = now.slice(5, 7) === "12" || now.slice(5) === "01-01";
  const want = pick ?? (rise && newYear ? newYearDay(now) : soon);
  const day = want > soon ? want : soon;
  const words = rise ? RISE : WHERE;
  const event = rise ? "해돋이" : "해넘이";
  const profile: Point[] = points(spot.rows);
  // 화면이 움직일 때마다 다시 계산하지 않는다
  const e = useMemo(() => sky(day, spot.lat, spot.lon, points(spot.rows)), [day, spot, sky]);
  // 오늘 해가 떠 있는 동안에는 지금 있는 자리를 그린다
  const up = useMemo(() => {
    const p = position(new Date(clock), spot.lat, spot.lon);
    return !rise && clock && day === now && clock < e.gone.getTime() && p.alt > 0 ? p : null;
  }, [clock, day, now, e, spot, rise]);
  const path = useMemo(() => {
    const t = e.gone.getTime(), from = up ? clock : rise ? t : t - 9e6, to = rise ? t + 9e6 : t;
    return Array.from({ length: 51 }, (_, i) => position(new Date(from + ((to - from) * i) / 50), spot.lat, spot.lon));
  }, [e, spot, rise, up, clock]);
  // 화면에 담는 방위. 나침반을 켜면 눈에 보이는 폭 그대로 둔다.
  const { gap, span: SPAN, center: home } = up && !live ? frame(up.az, e.az, width, spanOf(width)) : { gap: 0, span: spanOf(width), center: e.az };
  const from = useMemo(() => year(date, spot.lat, spot.lon, points(spot.rows), rise), [date, spot, rise]);
  const days = since(from, daysBetween(date, now));
  const runs = seaRuns(days), run = runs[0];
  const center = look ?? home;
  const say = (d: string) => (d === now ? "오늘" : d === addDays(now, 1) && d.slice(5) !== "01-01" ? "내일" : dateText(d));
  const label = say(day);
  const [lead, rest] = headline(days, now, rise);
  const goal = !pick && run?.start ? addDays(now, run.start) : day; // 날을 고르기 전에는 다음에 바다로 지는 날을 권한다
  // 좁은 화면에서 겹치지 않게, 가까이 붙은 날짜는 앞의 것만 적는다
  const marks = !run ? [0] : [...(run.start >= 45 ? [0] : []), run.start, ...(run.end < 364 && run.end - run.start >= 75 ? [run.end] : [])];

  useEffect(() => {
    const c = canvas.current!, x = fit(c), w = c.clientWidth, h = c.clientHeight;
    const base = Math.round(h * HORIZON), tone = rise ? DAWN : DUSK;
    const X = (az: number) => w / 2 + (((az - center + 540) % 360) - 180) * (w / SPAN);
    // 높은 산이 앞을 막는 곳은 덜 키워, 산과 해가 위의 글을 덮지 않게 한다
    // 지평선에 걸리면 안 보이므로 사라지기 12분 전(뜬 지 12분 뒤)의 자리를 쓴다
    const end = position(new Date(e.gone.getTime() + (rise ? 12 : -12) * 60_000), spot.lat, spot.lon), sun = up ?? end;
    let top = sun.alt;
    for (let a = Math.floor(home - SPAN / 2); a <= home + SPAN / 2; a++) top = Math.max(top, at(profile, a).deg);
    // 아래 설명 줄은 밀 때 길이가 바뀌므로, 큰 문장 아래에 설명 자리를 고정으로 둔다. 안 그러면 땅이 위아래로 튄다.
    const big = words_.current!.querySelector<HTMLElement>(".big")!;
    const below = words_.current!.offsetTop + big.offsetTop + big.offsetHeight + 60;
    const tall = Math.min(TALL, (base - below - 32) / (top * (w / SPAN)));
    const Y = (deg: number) => base - deg * tall * (w / SPAN);
    const fade = (from: number, to: number, colors: [number, string][]) => {
      const g = x.createLinearGradient(0, from, 0, to);
      for (const [at, color] of colors) g.addColorStop(at, color);
      return g;
    };
    x.fillStyle = fade(0, base, [0, 0.35, 0.72, 1].map((v, i) => [v, tone.sky[i]])); x.fillRect(0, 0, w, base);
    const sx = up && look == null ? Math.max(40, X(e.az) - gap * (w / SPAN)) : X(sun.az), sy = Y(sun.alt);
    const ex = X(end.az), ey = Y(end.alt), falling = up && Math.hypot(sx - ex, sy - ey) > 44;
    const glow = x.createRadialGradient(sx, sy, 0, sx, sy, 90);
    glow.addColorStop(0, "rgba(255,210,122,.8)"); glow.addColorStop(1, "rgba(255,210,122,0)");
    x.fillStyle = glow; x.fillRect(sx - 90, sy - 90, 180, 180);
    // 해가 지나는 길
    x.strokeStyle = "rgba(255,255,255,.55)"; x.setLineDash([2, 6]); x.beginPath();
    // 화면 밖 먼 점은 잇지 않는다. 이으면 반대편을 볼 때 선이 화면을 가로지른다.
    for (const p of path) if (Math.abs(((p.az - center + 540) % 360) - 180) < 90) x.lineTo(X(p.az), Y(p.alt));
    x.stroke(); x.setLineDash([]);
    x.fillStyle = tone.sun; x.beginPath(); x.arc(sx, sy, 24, 0, Math.PI * 2); x.fill();
    if (falling) { x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); x.arc(ex, ey, 16, 0, Math.PI * 2); x.stroke(); x.lineWidth = 1; }
    x.fillStyle = fade(base, h, [[0, tone.sea], [1, "#14181c"]]); x.fillRect(0, base, w, h - base);
    if (up ? !at(profile, sun.az).km : e.kind === "바다") {
      // 바다에 비친 해
      x.fillStyle = "#ffc46b";
      for (let i = 0; i < 12; i++) { x.globalAlpha = 0.75 - i * 0.055; x.fillRect(sx - 34 + i * 2 + (i % 2) * 9, base + 44 + i * 9, 68 - i * 4, 3); }
      x.globalAlpha = 1;
    }
    // 땅은 거리에 따라 색을 나눠, 먼 것부터 그린다
    const left = Math.floor(center - SPAN / 2) - 1, right = Math.ceil(center + SPAN / 2) + 1;
    for (const [band, near, far] of [[2, 8, Infinity], [1, 2, 8], [0, 0, 2]]) {
      x.fillStyle = tone.land[band]; x.beginPath(); x.moveTo(X(left), base + 1);
      for (let a = left; a <= right; a++) { const p = at(profile, a); x.lineTo(X(a), p.km && p.km >= near && p.km < far ? Y(Math.max(p.deg, 0.25)) : base); }
      x.lineTo(X(right), base + 1); x.fill();
    }
    x.fillStyle = "#f3ead8"; x.font = "13px system-ui"; x.textAlign = "center";
    const step = w / SPAN < 3.5 ? 30 : 15; // 넓게 담으면 눈금 글자가 겹친다
    for (let a = Math.ceil((center - SPAN / 2) / step) * step; a <= center + SPAN / 2; a += step) {
      x.fillRect(X(a), base + 10, 1, 5);
      const n = (a + 360) % 360; // 북쪽을 넘어가도 0~359로 적는다
      x.fillText(n % 45 === 0 ? dir(n) : `${n}°`, X(a), base + 30);
    }
    if (falling) {
      x.fillStyle = "#fff"; x.font = "700 14px system-ui"; x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 5;
      x.fillText("지금", sx, sy + 44 < base ? sy + 44 : sy - 34);
      x.textAlign = "left"; x.fillText(hm(e.gone), ex + 24, ey + 5);
      x.shadowBlur = 0;
    }
  });

  // 삼성 인터넷의 어두운 화면은 CSS 색을 뒤집어 손잡이를 감춘다. canvas에 그린 색은 그대로 둔다.
  useEffect(() => {
    const c = strip.current!, x = fit(c), w = c.clientWidth - 30, h = c.clientHeight; // 손잡이가 넘칠 자리: 양옆 15, 위아래 8
    const g = x.createLinearGradient(0, 8, 0, h - 8), [, , from, to] = (rise ? DAWN : DUSK).sky;
    g.addColorStop(0, from); g.addColorStop(1, to);
    x.clearRect(0, 0, w + 30, h);
    x.fillStyle = g;
    for (const r of runs) x.fillRect(15 + (w * r.start) / 365, 8, (w * (r.end - r.start + 1)) / 365, h - 16);
    x.fillStyle = "#fff";
    x.fillRect(13 + (w * daysBetween(now, day)) / 364, 0, 4, h);
  });

  const stop = () => { off.current(); off.current = () => {}; setLive(false); };
  // 삼성 인터넷은 첫 밀기에서 pointer 이벤트를 끊어서 touch와 mouse를 따로 받는다.
  const pan = (x: number, width: number) => {
    const d = drag.current == null ? 0 : x - drag.current;
    if (!d) return;
    drag.current = x;
    stop();
    setLook((v) => ((v ?? home) - d * (SPAN / width) + 360) % 360);
  };
  const before = useRef<string | null>(null); // 띠 위에서 화면을 넘기면 손을 댄 자리로 날이 바뀌므로, 원래 날로 되돌린다
  const start = useRef<{ x: number; y: number } | null>(null);
  const release = () => { drag.current = null; start.current = null; };

  async function compass() {
    if (live) return stop();
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (D.requestPermission && (await D.requestPermission().catch(() => "denied")) !== "granted") return setSkyNote(COMPASS_DENIED);
    let got = false;
    const on = (ev: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const h = ev.webkitCompassHeading ?? (ev.absolute && ev.alpha != null ? heading(ev.alpha, ev.beta ?? 90, ev.gamma ?? 0) : null);
      if (h == null) return;
      got = true; setSkyNote("");
      const to = trueNorth(h);
      setLook((v) => (v == null ? to : ease(v, to)));
    };
    const name = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    setLook(null);
    window.addEventListener(name, on as EventListener);
    const timer = setTimeout(() => { if (!got) { stop(); setSkyNote(COMPASS_SILENT); } }, 2000);
    off.current = () => { clearTimeout(timer); window.removeEventListener(name, on as EventListener); };
    setLive(true);
  }

  // 받은 사람도 같은 날, 같은 화면을 본다
  const url = () => {
    const root = `${location.origin}${location.pathname.replace(/(p\/[^/]+\/)?$/, "")}`;
    // 검색해 고른 곳만 주소에 담는다. 지금 내 위치는 담지 않는다.
    if (!spot.id && !spot.picked) return root;
    const turned = spot.picked || rise !== !!spot.rise ? [rise ? "rise" : "set"] : [];
    return `${root}${spot.id ? `p/${spot.id}/` : ""}#${[...turned, `d=${day.slice(5).replace("-", "")}`, ...(spot.picked ? [toHash(spot.picked)] : [])].join("&")}`;
  };

  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics(`${spot.name} ${event} (${words[e.kind]})`, e.gone, url())], { type: "text/calendar" }));
    a.download = "haegajyeo.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    setNote(`${dateText(day)} ${hm(e.gone)} 30분 전 일정 파일을 만들었습니다.`);
  }

  async function send() {
    const text = `${spot.id || spot.picked ? spot.name : "내가 있는 곳"}, ${dateText(day)} ${hm(e.gone)}에 해가 ${words[e.kind]} ${rise ? "떠요" : "져요"}. ${url()}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setNote(COPIED); }
    } catch {}
  }

  const turn = (to: boolean) => { setRise(to); setLook(null); setNote(""); setSkyNote(""); };
  const late = Math.round((e.gone.getTime() - e.set.getTime()) / 60_000);

  return (
    <div className={`scene${rise ? " dawn" : ""}`}>
      <div className="turn" role="group" aria-label="해넘이와 해돋이">
        <button aria-pressed={!rise} onClick={() => turn(false)}>해넘이</button>
        <button aria-pressed={rise} onClick={() => turn(true)}>{newYear ? "새해 해돋이" : "해돋이"}</button>
      </div>
      <div className="year">
        <Title><small>{spot.name}</small> <b>{lead}</b> <br />{rest}</Title>
        <div className="strip">
          <canvas ref={strip} aria-hidden="true" />
          <input type="range" min={0} max={364} value={daysBetween(now, day)} aria-label="날짜" aria-valuetext={`${label}, 해가 ${words[e.kind]} ${rise ? "떠요" : "져요"}`}
            onChange={(ev) => { setPick(addDays(now, +ev.target.value)); setLook(null); }}
            onPointerDown={() => { before.current = pick; }} onPointerCancel={() => setPick(before.current)} />
        </div>
        <p className="ticks" aria-hidden="true">{marks.map((i) => <span key={i} style={{ left: `${i / 3.64}%`, transform: `translateX(-${i / 3.64}%)` }}>{i ? dateText(addDays(now, i)) : "오늘"}</span>)}</p>
        <button className="primary" onClick={() => { setPick(goal); setLook(null); stage.current!.scrollIntoView(); }}>{say(goal)} 수평선 보기</button>
      </div>
      <div className="stage" ref={stage}>
        <canvas
          ref={canvas} className="sky" role="img"
          aria-label={`${dir(center)}쪽 수평선. 해는 방위 ${Math.round(e.az)}도에서 ${words[e.kind]} ${rise ? "뜹니다" : "사라집니다"}.${up ? ` 지금 해는 ${dir(up.az)}쪽 높이 ${Math.round(up.alt)}도에 있습니다.` : ""}`}
          onTouchStart={(ev) => { start.current = { x: ev.touches[0].clientX, y: ev.touches[0].clientY }; drag.current = null; }}
          onTouchMove={(ev) => {
            const t = ev.touches[0], from = start.current;
            if (!from) return;
            if (drag.current == null) {
              const dx = Math.abs(t.clientX - from.x), dy = Math.abs(t.clientY - from.y);
              if (Math.max(dx, dy) < 6) return;
              if (dy > dx) return release(); // 화면을 위아래로 넘기는 손짓
              drag.current = from.x;
            }
            pan(t.clientX, ev.currentTarget.clientWidth);
          }}
          onTouchEnd={release} onTouchCancel={release}
          onMouseDown={(ev) => { drag.current = ev.clientX; }}
          onMouseMove={(ev) => pan(ev.clientX, ev.currentTarget.clientWidth)}
          onMouseUp={release} onMouseLeave={release}
        />
        <div className="words" ref={words_}>
          <p className="name">{spot.name} · {label} {hm(e.gone)}</p>
          <p className="big" aria-live="polite">해가 <b>{words[e.kind].replace("·", "\u2060·\u2060")}</b> {rise ? "떠요" : "져요"}</p>
          <p className="why">
            {Math.abs(((center - e.az + 540) % 360) - 180) > SPAN / 2
              ? <button className="text" onClick={() => setLook(null)}>해 {rise ? "뜨는" : "지는"} 쪽({dir(e.az)})으로 돌아가기</button>
              : e.point.km ? `${e.point.km}km 앞, 높이 ${e.point.m}m인 땅${rise ? " 위로 올라옵니다" : "에 가려집니다"}.` : "앞을 가리는 땅이 없습니다."}
            {!rise && late < -3 && ` 달력의 해넘이(${hm(e.set)})보다 ${-late}분 먼저 사라집니다.`}
            {rise && Math.abs(late) > 3 && ` 달력의 해돋이(${hm(e.set)})보다 ${Math.abs(late)}분 ${late > 0 ? "늦게" : "먼저"} 보입니다.`}
          </p>
        </div>
        <div className="dock">
          <p className="status" role="status">{skyNote}</p>
          <p className="mouse">수평선을 마우스로 끌어 둘러보세요. 휴대폰에서 열면 몸을 돌려 볼 수 있습니다.</p>
          <button className="primary" aria-pressed={live} onClick={compass}>{live ? "나침반 끄기" : "휴대폰을 들고 몸 돌려 보기"}</button>
        </div>
      </div>
      <div className="panel">
        <div>
          <p className="meta"><span className="swipe">수평선을 옆으로 밀어 둘러봅니다. </span>지형이 잘 보이도록 높이를 키워 그렸습니다(최대 {TALL}배). {seaText(days, rise)}</p>
          <div className="actions">
            <button className="secondary" onClick={save}>달력에 담기</button>
            <button className="secondary" onClick={send}>같이 갈 사람에게 보내기</button>
          </div>
          {rise && day !== newYearDay(now) && newYearDay(now) >= soon && <button className="text" onClick={() => { setPick(newYearDay(now)); setLook(null); }}>1월 1일 첫 해 보기</button>}
          <p className="meta status" role="status">{note}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
