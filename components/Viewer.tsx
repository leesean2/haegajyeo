"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ease, heading, hm, position, today, trueNorth } from "../lib/sun.ts";
import { AZ, horizon, sampler, tileUrl, type Point } from "../lib/terrain.ts";
import { at, dayOf, evening, ics, inKorea, months, morning, newYearDay, nextRise, points, RISE, seaText, WHERE } from "../lib/view.ts";

const SPAN = 60, H = 300, BASE = 220, PX = 13; // 화면에 담는 방위, 높이, 수평선 위치, 1도의 픽셀
const COMPASS = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
const dir = (az: number) => COMPASS[Math.round(az / 45) % 8];

type Spot = { id: string; name: string; lat: number; lon: number; rows: number[][]; rise?: boolean };

const browserHeight = () => sampler(async (z, x, y) => {
  const res = await fetch(tileUrl(z, x, y), { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(String(res.status));
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none" });
  const c = new OffscreenCanvas(256, 256).getContext("2d")!;
  c.drawImage(bmp, 0, 0);
  return { data: c.getImageData(0, 0, 256, 256).data, channels: 4 };
});

// titles는 [해넘이, 해돋이] 제목, spots는 홈에서 해돋이를 볼 때 보여 줄 명소 링크다.
export default function Viewer({ spot: first, date, titles, spots }: { spot: Spot; date: string; titles: [string, string]; spots?: React.ReactNode }) {
  const [spot, setSpot] = useState(first);
  const [now, setNow] = useState(date);
  const [month, setMonth] = useState(0);
  const [rise, setRise] = useState(!!first.rise);
  const [newYear, setNewYear] = useState(false);
  const [morningDay, setMorningDay] = useState(date);
  const [look, setLook] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<number | null>(null);
  const off = useRef<() => void>(() => {});
  const [, setWidth] = useState(0);

  useEffect(() => {
    const t = today();
    setNow(t);
    setMorningDay(nextRise(new Date()));
    // 연말에는 새해 첫 해를 먼저 보여 준다
    setNewYear(t.slice(5, 7) === "12" || t.slice(5) === "01-01");
    if (location.hash === "#rise") setRise(true);
    if (location.hash === "#set") setRise(false);
    const size = () => setWidth(innerWidth);
    addEventListener("resize", size);
    return () => { removeEventListener("resize", size); off.current(); };
  }, []);

  const year = +now.slice(0, 4);
  const first1 = rise && newYear;
  const day = first1 ? newYearDay(now) : dayOf(rise && !month ? morningDay : now, month);
  const sky = rise ? morning : evening;
  const words = rise ? RISE : WHERE;
  const event = rise ? "해돋이" : "해넘이";
  const profile: Point[] = points(spot.rows);
  // 화면이 움직일 때마다 다시 계산하지 않는다
  const e = useMemo(() => sky(day, spot.lat, spot.lon, points(spot.rows)), [day, spot, sky]);
  const path = useMemo(() => Array.from({ length: 51 }, (_, i) => position(new Date(e.gone.getTime() + (rise ? i * 3 : i * 3 - 150) * 60_000), spot.lat, spot.lon)), [e, spot, rise]);
  const center = look ?? e.az;
  const label = first1 ? "1월 1일" : month ? `${month}월 15일` : rise && morningDay !== now ? "내일" : "오늘";
  // 밀 때마다 열두 달을 다시 계산하지 않는다
  const sea = useMemo(() => seaText(months(year, spot.lat, spot.lon, points(spot.rows), rise), rise), [year, spot, rise]);

  useEffect(() => {
    const c = canvas.current!, x = c.getContext("2d")!;
    const w = c.clientWidth, r = devicePixelRatio || 1;
    // 크기가 같을 때 버퍼를 새로 만들면 프레임이 밀린다
    if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = H * r; }
    x.setTransform(r, 0, 0, r, 0, 0);
    const X = (az: number) => w / 2 + (((az - center + 540) % 360) - 180) * (w / SPAN);
    const Y = (deg: number) => BASE - deg * PX;
    x.fillStyle = "#e9a15c"; x.fillRect(0, 0, w, H);
    x.fillStyle = "#f2c078"; x.fillRect(0, BASE - 60, w, 60);
    // 해가 지나는 길
    x.strokeStyle = "#7a3b17"; x.setLineDash([4, 6]); x.beginPath();
    // 화면 밖 먼 점은 잇지 않는다. 이으면 반대편을 볼 때 선이 화면을 가로지른다.
    for (const p of path) if (Math.abs(((p.az - center + 540) % 360) - 180) < 90) x.lineTo(X(p.az), Y(p.alt));
    x.stroke(); x.setLineDash([]);
    // 지평선에 걸리면 안 보이므로 사라지기 12분 전(뜬 지 12분 뒤)의 자리에 그린다
    const sun = position(new Date(e.gone.getTime() + (rise ? 12 : -12) * 60_000), spot.lat, spot.lon);
    x.fillStyle = "#c8321b"; x.beginPath(); x.arc(X(sun.az), Y(sun.alt), 16, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#1c4a5e"; x.fillRect(0, BASE, w, H - BASE);
    const left = Math.floor(center - SPAN / 2) - 1, right = Math.ceil(center + SPAN / 2) + 1;
    x.fillStyle = "#14181c"; x.beginPath(); x.moveTo(X(left), BASE);
    for (let a = left; a <= right; a++) { const p = at(profile, a); x.lineTo(X(a), p.km ? Y(Math.max(p.deg, 0.25)) : BASE); }
    x.lineTo(X(right), BASE); x.fill();
    x.fillStyle = "#f3ead8"; x.font = "14px system-ui"; x.textAlign = "center";
    for (let a = Math.ceil((center - SPAN / 2) / 15) * 15; a <= center + SPAN / 2; a += 15) {
      x.fillRect(X(a), H - 30, 1, 6);
      const n = (a + 360) % 360; // 북쪽을 넘어가도 0~359로 적는다
      x.fillText(n % 45 === 0 ? dir(n) : `${n}°`, X(a), H - 8);
    }
  });

  const stop = () => { off.current(); off.current = () => {}; setLive(false); };
  // 삼성 인터넷은 첫 밀기에서 pointer 이벤트를 끊어서 touch와 mouse를 따로 받는다.
  const pan = (x: number, width: number) => {
    const d = drag.current == null ? 0 : x - drag.current;
    if (!d) return;
    drag.current = x;
    stop();
    setLook((v) => ((v ?? e.az) - d * (SPAN / width) + 360) % 360);
  };
  const start = useRef<{ x: number; y: number } | null>(null);
  const release = () => { drag.current = null; start.current = null; };

  async function compass() {
    if (live) return stop();
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (D.requestPermission && (await D.requestPermission().catch(() => "denied")) !== "granted") return setNote("방향 권한이 없어 손가락으로 밀어 봅니다.");
    let got = false;
    const on = (ev: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const h = ev.webkitCompassHeading ?? (ev.absolute && ev.alpha != null ? heading(ev.alpha, ev.beta ?? 90, ev.gamma ?? 0) : null);
      if (h == null) return;
      got = true; setNote("");
      const to = trueNorth(h);
      setLook((v) => (v == null ? to : ease(v, to)));
    };
    const name = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    setLook(null);
    window.addEventListener(name, on as EventListener);
    const timer = setTimeout(() => { if (!got) { stop(); setNote("이 기기에서는 나침반을 읽지 못했습니다. 그림을 옆으로 밀어 보세요."); } }, 2000);
    off.current = () => { clearTimeout(timer); window.removeEventListener(name, on as EventListener); };
    setLive(true);
  }

  function here() {
    if (!navigator.geolocation) return setNote("이 브라우저는 위치를 알 수 없습니다.");
    stop();
    setNote("위치를 확인하는 중입니다.");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (!inKorea(coords.latitude, coords.longitude)) return setNote("지금은 국내 위치만 계산합니다.");
      setNote("주변 높이를 받는 중입니다.");
      const slow = setTimeout(() => setNote("높이 자료가 늦게 오고 있습니다. 조금만 기다려 주세요."), 6000);
      try {
        const got = await horizon(coords.latitude, coords.longitude, AZ, browserHeight());
        setSpot({ id: "", name: "지금 내 위치", lat: coords.latitude, lon: coords.longitude, rows: got.map((p) => [p.deg, p.km, p.m]) });
        setLook(null); setNote("");
      } catch {
        setNote("높이 자료를 받지 못했습니다. 연결을 확인하고 다시 눌러 주세요.");
      } finally { clearTimeout(slow); }
    }, () => setNote("위치를 받지 못했습니다. 위치 권한을 확인해 주세요."), { timeout: 15_000 });
  }

  // 화면 기본값과 다른 쪽을 보고 있으면 주소에 남겨, 받은 사람도 같은 화면을 본다
  const url = () => `${location.origin}${location.pathname.replace(/(p\/[^/]+\/)?$/, spot.id ? `p/${spot.id}/` : "")}${rise === !!first.rise ? "" : rise ? "#rise" : "#set"}`;

  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics(`${spot.name} ${event} (${words[e.kind]})`, e.gone, url())], { type: "text/calendar" }));
    a.download = "haegajyeo.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    setNote(`${label} ${hm(e.gone)} 30분 전 일정 파일을 만들었습니다.`);
  }

  async function send() {
    const text = `${spot.id ? spot.name : "내가 있는 곳"}, ${label} ${hm(e.gone)}에 해가 ${words[e.kind]} ${rise ? "떠요" : "져요"}. ${url()}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setNote("보낼 글을 복사했습니다."); }
    } catch {}
  }

  const turn = (to: boolean) => { setRise(to); setMonth(0); setLook(null); setNote(""); };
  const late = Math.round((e.gone.getTime() - e.set.getTime()) / 60_000);

  return (
    <section className="viewer">
      <h1>{titles[rise ? 1 : 0]}</h1>
      <div className="turn" role="group" aria-label="해넘이와 해돋이">
        <button aria-pressed={!rise} onClick={() => turn(false)}>해넘이</button>
        <button aria-pressed={rise} onClick={() => turn(true)}>해돋이{(now.slice(5, 7) === "12" || now.slice(5) === "01-01") && " · 새해 첫 해"}</button>
      </div>
      {rise && spots}
      <p className="name">{spot.name}, {label} {hm(e.gone)}</p>
      <p className="big" aria-live="polite">해가 <b>{words[e.kind]}</b> {rise ? "떠요" : "져요"}</p>
      <canvas
        ref={canvas} className="sky" role="img"
        aria-label={`${dir(center)}쪽 수평선. 해는 방위 ${Math.round(e.az)}도에서 ${words[e.kind]} ${rise ? "뜹니다" : "사라집니다"}.`}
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
      <p className="meta">
        {Math.abs(((center - e.az + 540) % 360) - 180) > SPAN / 2
          ? <button className="text" onClick={() => setLook(null)}>해 {rise ? "뜨는" : "지는"} 쪽({dir(e.az)})으로 돌아가기</button>
          : e.point.km ? `${e.point.km}km 앞, 높이 ${e.point.m}m인 땅${rise ? " 위로 올라옵니다" : "에 가려집니다"}.` : "앞을 가리는 땅이 없습니다."}
        {!rise && late < -3 && ` 달력의 해넘이(${hm(e.set)})보다 ${-late}분 먼저 사라집니다.`}
        {rise && Math.abs(late) > 3 && ` 달력의 해돋이(${hm(e.set)})보다 ${Math.abs(late)}분 ${late > 0 ? "늦게" : "먼저"} 보입니다.`}
      </p>
      <button className="primary" aria-pressed={live} onClick={compass}>{live ? "나침반 끄기" : "휴대폰을 들고 몸을 돌려 보기"}</button>
      <label className="when">언제 <b>{label}</b>
        <input type="range" min={0} max={12} value={month} onChange={(ev) => { setMonth(+ev.target.value); setNewYear(false); setLook(null); }} />
      </label>
      {rise && !newYear && <button className="text" onClick={() => { setNewYear(true); setMonth(0); setLook(null); }}>1월 1일 첫 해 보기</button>}
      <p className="meta">{sea}</p>
      <div className="actions">
        <button className="secondary" onClick={save}>달력에 담기</button>
        <button className="secondary" onClick={send}>같이 갈 사람에게 보내기</button>
      </div>
      <button className="text" onClick={here}>지금 내 위치에서 보기</button>
      {spot !== first && <button className="text" onClick={() => { setSpot(first); setLook(null); setNote(""); }}>{first.name}(으)로 돌아가기</button>}
      <p className="meta" role="status">{note}</p>
    </section>
  );
}
