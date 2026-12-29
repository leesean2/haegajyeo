"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { coords, found, fromHash, searchUrl, toHash, type Found } from "../lib/find.ts";
import { ease, heading, hm, position, today, trueNorth } from "../lib/sun.ts";
import { AZ, horizon, sampler, tileUrl, type Point } from "../lib/terrain.ts";
import { at, dayOf, evening, ics, inKorea, months, morning, newYearDay, points, RISE, seaText, upcoming, WHERE } from "../lib/view.ts";

// 넓은 화면은 더 넓은 방위를 담는다. 그대로 두면 땅이 지나치게 커진다.
const spanOf = (width: number) => (width >= 900 ? 110 : 50);
const TALL = 3, HORIZON = 0.68; // 세로를 키우는 최대 배수, 수평선 위치
// 하늘(위에서 아래), 바다, 땅(가까운 것부터)
const DUSK = { sky: ["#231f47", "#6b3a6e", "#d65f4f", "#ffb45e"], sea: "#a0495a", sun: "#ffcf5c", land: ["#171320", "#512c47", "#8a4258"] };
const DAWN = { sky: ["#141a3a", "#3f3d74", "#b4668a", "#f7b28a"], sea: "#7a5a80", sun: "#ffd9a0", land: ["#171320", "#3d2f55", "#6d4a72"] };
const COMPASS = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
const dir = (az: number) => COMPASS[Math.round(az / 45) % 8];

type Spot = { id: string; name: string; lat: number; lon: number; rows: number[][]; rise?: boolean; picked?: Found };
const SAVED = "haegajyeo.places";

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
  const [clock, setClock] = useState(0); // 화면을 연 시각. 0은 아직 모름
  const [look, setLook] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState("");
  const [findNote, setFindNote] = useState("");
  const [skyNote, setSkyNote] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[]>([]);
  const [saved, setSaved] = useState<Found[]>([]);
  const asked = useRef(0); // 늦게 온 답이 새로 고른 곳을 덮지 않게
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<number | null>(null);
  const words_ = useRef<HTMLDivElement>(null);
  const off = useRef<() => void>(() => {});
  const [width, setWidth] = useState(0);
  const SPAN = spanOf(width); // 화면에 담는 방위

  useEffect(() => {
    const t = today();
    setNow(t);
    setClock(Date.now());
    // 연말에는 새해 첫 해를 먼저 보여 준다
    setNewYear(t.slice(5, 7) === "12" || t.slice(5) === "01-01");
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.has("rise")) setRise(true);
    if (h.has("set")) setRise(false);
    const shared = fromHash(location.hash);
    if (shared) show(shared, false);
    try { setSaved(JSON.parse(localStorage.getItem(SAVED) ?? "[]")); } catch {}
    const size = () => setWidth(innerWidth);
    size();
    addEventListener("resize", size);
    return () => { removeEventListener("resize", size); off.current(); };
  }, []);

  const year = +now.slice(0, 4);
  const first1 = rise && newYear;
  const sky = rise ? morning : evening;
  // 해가 이미 지거나 뜬 뒤에 열면 내일 것을 보여 준다
  const soon = useMemo(() => upcoming(now, clock, (d) => sky(d, spot.lat, spot.lon, points(spot.rows)).gone), [now, clock, spot, sky]);
  const day = first1 ? newYearDay(now) : dayOf(soon, month);
  const words = rise ? RISE : WHERE;
  const event = rise ? "해돋이" : "해넘이";
  const profile: Point[] = points(spot.rows);
  // 화면이 움직일 때마다 다시 계산하지 않는다
  const e = useMemo(() => sky(day, spot.lat, spot.lon, points(spot.rows)), [day, spot, sky]);
  const path = useMemo(() => Array.from({ length: 51 }, (_, i) => position(new Date(e.gone.getTime() + (rise ? i * 3 : i * 3 - 150) * 60_000), spot.lat, spot.lon)), [e, spot, rise]);
  const center = look ?? e.az;
  const label = first1 ? "1월 1일" : month ? `${month}월 15일` : soon !== now ? "내일" : "오늘";
  // 밀 때마다 열두 달을 다시 계산하지 않는다
  const sea = useMemo(() => seaText(months(year, spot.lat, spot.lon, points(spot.rows), rise), rise), [year, spot, rise]);

  useEffect(() => {
    const c = canvas.current!, x = c.getContext("2d")!;
    const w = c.clientWidth, h = c.clientHeight, r = devicePixelRatio || 1;
    // 크기가 같을 때 버퍼를 새로 만들면 프레임이 밀린다
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    x.setTransform(r, 0, 0, r, 0, 0);
    const base = Math.round(h * HORIZON), tone = rise ? DAWN : DUSK;
    const X = (az: number) => w / 2 + (((az - center + 540) % 360) - 180) * (w / SPAN);
    // 높은 산이 앞을 막는 곳은 덜 키워, 산과 해가 위의 글을 덮지 않게 한다
    const sun = position(new Date(e.gone.getTime() + (rise ? 12 : -12) * 60_000), spot.lat, spot.lon);
    let top = sun.alt;
    for (let a = Math.floor(e.az - SPAN / 2); a <= e.az + SPAN / 2; a++) top = Math.max(top, at(profile, a).deg);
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
    // 지평선에 걸리면 안 보이므로 사라지기 12분 전(뜬 지 12분 뒤)의 자리에 그린다
    const sx = X(sun.az), sy = Y(sun.alt);
    const glow = x.createRadialGradient(sx, sy, 0, sx, sy, 90);
    glow.addColorStop(0, "rgba(255,210,122,.8)"); glow.addColorStop(1, "rgba(255,210,122,0)");
    x.fillStyle = glow; x.fillRect(sx - 90, sy - 90, 180, 180);
    // 해가 지나는 길
    x.strokeStyle = "rgba(255,255,255,.55)"; x.setLineDash([2, 6]); x.beginPath();
    // 화면 밖 먼 점은 잇지 않는다. 이으면 반대편을 볼 때 선이 화면을 가로지른다.
    for (const p of path) if (Math.abs(((p.az - center + 540) % 360) - 180) < 90) x.lineTo(X(p.az), Y(p.alt));
    x.stroke(); x.setLineDash([]);
    x.fillStyle = tone.sun; x.beginPath(); x.arc(sx, sy, 24, 0, Math.PI * 2); x.fill();
    x.fillStyle = fade(base, h, [[0, tone.sea], [1, "#14181c"]]); x.fillRect(0, base, w, h - base);
    if (e.kind === "바다") {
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
    for (let a = Math.ceil((center - SPAN / 2) / 15) * 15; a <= center + SPAN / 2; a += 15) {
      x.fillRect(X(a), base + 10, 1, 5);
      const n = (a + 360) % 360; // 북쪽을 넘어가도 0~359로 적는다
      x.fillText(n % 45 === 0 ? dir(n) : `${n}°`, X(a), base + 30);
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
    if (D.requestPermission && (await D.requestPermission().catch(() => "denied")) !== "granted") return setSkyNote("방향 권한이 없어 손가락으로 밀어 봅니다.");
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
    const timer = setTimeout(() => { if (!got) { stop(); setSkyNote("이 기기에서는 나침반을 읽지 못했습니다. 그림을 옆으로 밀어 보세요."); } }, 2000);
    off.current = () => { clearTimeout(timer); window.removeEventListener(name, on as EventListener); };
    setLive(true);
  }

  const keep = (list: Found[]) => { setSaved(list); try { localStorage.setItem(SAVED, JSON.stringify(list)); } catch {} };
  const home = () => { asked.current++; setSpot(first); setLook(null); setNote(""); setFindNote(""); setSkyNote(""); };

  // 고른 곳의 수평선을 휴대폰에서 바로 계산한다. picked가 없으면 지금 내 위치다.
  async function compute(name: string, lat: number, lon: number, setNote: (text: string) => void, picked?: Found) {
    const mine = ++asked.current;
    setNote("주변 높이를 받는 중입니다.");
    const slow = setTimeout(() => setNote("높이 자료가 늦게 오고 있습니다. 조금만 기다려 주세요."), 6000);
    try {
      const height = browserHeight();
      const got = await horizon(lat, lon, AZ, height, picked?.ele ?? (await height(lat, lon, 14)));
      if (mine !== asked.current) return false;
      setSpot({ id: "", name, lat, lon, rows: got.map((p) => [p.deg, p.km, p.m]), picked });
      setLook(null); setNote("");
      return true;
    } catch {
      if (mine === asked.current) setNote("높이 자료를 받지 못했습니다. 연결을 확인하고 다시 눌러 주세요.");
      return false;
    } finally { clearTimeout(slow); }
  }

  async function show(f: Found, remember = true) {
    stop(); setResults([]);
    if ((await compute(f.name, f.lat, f.lon, setFindNote, f)) && remember) {
      let list: Found[] = [];
      try { list = JSON.parse(localStorage.getItem(SAVED) ?? "[]"); } catch {}
      keep([f, ...list.filter((x) => x.lat !== f.lat || x.lon !== f.lon)].slice(0, 5));
    }
  }

  async function search(ev: React.FormEvent) {
    ev.preventDefault();
    const q = query.trim();
    if (!q) return;
    const at = coords(q);
    if (at) return show(at);
    const mine = ++asked.current;
    setResults([]); setFindNote("장소를 찾는 중입니다.");
    try {
      const ask = async (text: string) => {
        const res = await fetch(searchUrl(text), { signal: AbortSignal.timeout(15_000) });
        if (!res.ok) throw new Error(String(res.status));
        return found(await res.json());
      };
      let list = await ask(q);
      // "지리산 천왕봉"처럼 적으면 못 찾아, 봉우리 이름만으로 한 번 더 묻는다. 1초에 한 번이 이용 규칙이다.
      if (!list.length && /\s/.test(q)) {
        await new Promise((r) => setTimeout(r, 1100));
        list = await ask(q.split(/\s+/).at(-1)!);
      }
      if (mine !== asked.current) return;
      setResults(list);
      setFindNote(list.length ? "" : "찾지 못했습니다. 봉우리 이름이나 \"37.65, 126.97\" 같은 좌표로 적어 보세요.");
    } catch {
      if (mine === asked.current) setFindNote("장소 검색이 되지 않습니다. 잠시 뒤 다시 눌러 주세요.");
    }
  }

  function here() {
    if (!navigator.geolocation) return setNote("이 브라우저는 위치를 알 수 없습니다.");
    stop();
    const mine = ++asked.current;
    setNote("위치를 확인하는 중입니다.");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (mine !== asked.current) return;
      if (!inKorea(coords.latitude, coords.longitude)) return setNote("지금은 국내 위치만 계산합니다.");
      compute("지금 내 위치", coords.latitude, coords.longitude, setNote);
    }, () => setNote("위치를 받지 못했습니다. 위치 권한을 확인해 주세요."), { timeout: 15_000 });
  }

  // 화면 기본값과 다른 쪽을 보고 있으면 주소에 남겨, 받은 사람도 같은 화면을 본다
  const url = () => {
    const root = `${location.origin}${location.pathname.replace(/(p\/[^/]+\/)?$/, "")}`;
    // 검색해 고른 곳만 주소에 담는다. 지금 내 위치는 담지 않는다.
    if (spot.picked) return `${root}#${rise ? "rise" : "set"}&${toHash(spot.picked)}`;
    return `${root}${spot.id ? `p/${spot.id}/` : ""}${rise === !!first.rise ? "" : rise ? "#rise" : "#set"}`;
  };

  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics(`${spot.name} ${event} (${words[e.kind]})`, e.gone, url())], { type: "text/calendar" }));
    a.download = "haegajyeo.ics";
    a.click();
    URL.revokeObjectURL(a.href);
    setNote(`${label} ${hm(e.gone)} 30분 전 일정 파일을 만들었습니다.`);
  }

  async function send() {
    const text = `${spot.id || spot.picked ? spot.name : "내가 있는 곳"}, ${label} ${hm(e.gone)}에 해가 ${words[e.kind]} ${rise ? "떠요" : "져요"}. ${url()}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setNote("보낼 글을 복사했습니다."); }
    } catch {}
  }

  const turn = (to: boolean) => { setRise(to); setMonth(0); setLook(null); setNote(""); setSkyNote(""); };
  const late = Math.round((e.gone.getTime() - e.set.getTime()) / 60_000);

  return (
    <section className="viewer">
      <div className="stage">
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
        <div className="turn" role="group" aria-label="해넘이와 해돋이">
          <button aria-pressed={!rise} onClick={() => turn(false)}>해넘이</button>
          <button aria-pressed={rise} onClick={() => turn(true)}>{(now.slice(5, 7) === "12" || now.slice(5) === "01-01") ? "새해 해돋이" : "해돋이"}</button>
        </div>
        <div className="words" ref={words_}>
          <h1>{titles[rise ? 1 : 0]}</h1>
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
          <button className="more" onClick={() => document.getElementById("more")!.scrollIntoView({ behavior: "smooth" })}>내려서 다른 곳 찾기 ⌄</button>
        </div>
      </div>
      <p className="meta tall" id="more"><span className="swipe">수평선을 옆으로 밀어 둘러봅니다. </span>지형이 잘 보이도록 높이를 키워 그렸습니다(최대 {TALL}배).</p>
      <div className="panel">
      <div>
      <form className="find" onSubmit={search}>
        <input type="search" value={query} maxLength={40} onChange={(ev) => setQuery(ev.target.value)} placeholder="산봉우리, 바닷가 이름 (예: 천왕봉)" aria-label="해를 볼 곳 이름" />
        <button className="secondary">찾기</button>
      </form>
      <p className="meta status" role="status">{findNote}</p>
      {results.length > 0 && <ul className="found">
        {results.map((f) => <li key={`${f.lat},${f.lon}`}><button onClick={() => show(f)}><b>{f.name}</b> <span>{f.where}{f.ele ? ` · ${Math.round(f.ele)}m` : ""}</span></button></li>)}
      </ul>}
      {saved.length > 0 && <p className="crumb saved">내 장소 {saved.map((f) => <span key={`${f.lat},${f.lon}`}><button className="text" onClick={() => show(f)}>{f.name}</button><button className="drop" aria-label={`${f.name} 지우기`} onClick={() => keep(saved.filter((x) => x !== f))}>×</button></span>)}</p>}
      {rise && spots}
      </div>
      <div>
      <label className="when">언제 <b>{label}</b>
        <input type="range" min={0} max={12} value={month} aria-valuetext={label} onChange={(ev) => { setMonth(+ev.target.value); setNewYear(false); setLook(null); }} />
      </label>
      {rise && !newYear && <button className="text" onClick={() => { setNewYear(true); setMonth(0); setLook(null); }}>1월 1일 첫 해 보기</button>}
      <p className="meta">{sea}</p>
      <div className="actions">
        <button className="secondary" onClick={save}>달력에 담기</button>
        <button className="secondary" onClick={send}>같이 갈 사람에게 보내기</button>
      </div>
      <button className="text" onClick={here}>지금 내 위치에서 보기</button>
      {spot !== first && <button className="text" onClick={home}>{first.name}(으)로 돌아가기</button>}
      <p className="meta status" role="status">{note}</p>
      </div>
      </div>
    </section>
  );
}
