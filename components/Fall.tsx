"use client";
import { useEffect, useRef, useState } from "react";
import { share } from "./Actions.tsx";
import { useNow } from "./Today.tsx";
import { hm, position } from "../lib/sun.ts";
import { addDays, at, clock, dateText, daysBetween, dayUrl, DUSK, evening, fromWest, nextSea, plan, seaFrom, short, since, split } from "../lib/view.ts";

type Spot = { id: string; name: string; days: number[]; url: string; page: string; lat: number; lon: number; count: number; land: number[][] };

const GOING = "haegajyeo.going"; // 가기로 한 곳과 날. 이 기기에만 저장한다
const MIN = 60_000, R = 30, TOUCH = 120;
// 낮의 색. 해가 내려가는 만큼 저녁(DUSK)으로 섞는다.
const NOON = { sky: ["#f0a860", "#f5bb74", "#fad090", "#ffe3ad"], sea: ["#c08a62", "#5a3a34"], land: ["#4a2c2c", "#7a4c40", "#a8745a"], sun: "#fff6d8", ink: "#2a1420" };
const mix = (a: string, b: string, f: number) => `rgb(${[1, 3, 5].map((i) => { const [p, q] = [a, b].map((s) => parseInt(s.slice(i, i + 2), 16)); return Math.round(p + (q - p) * f); })})`;

/** 첫 화면. 해를 끌어내리면 시각이 흐르고, 그곳의 지형에서 바다로 지는지 땅 뒤로 지는지 보인다. */
export default function Fall({ date, places, source }: { date: string; places: Spot[]; source: React.ReactNode }) {
  const now = useNow(date);
  const gap = daysBetween(date, now.day);
  const { late, sea, wait, never } = split(places, gap, now.min);
  const order = [...sea, ...wait, ...never];
  const [{ id, turn }, setPick] = useState({ id: "", turn: 0 }); // 같은 곳을 다시 눌러도 처음부터 보이게 turn을 센다
  const spot = order.find((p) => p.id === id) ?? sea.find((p) => late || p.min >= now.min) ?? order[0];
  const day = addDays(date, gap + late), name = short(spot.name);
  const [done, setDone] = useState(false);
  const [dusk, setDusk] = useState(false);
  const [kept, setKept] = useState(false);
  const [note, setNote] = useState("");
  const [going, setGoing] = useState<{ id: string; day: string } | null>(null);
  const [far, setFar] = useState(0); // 앞을 가리는 땅까지의 거리(km)
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const low = useRef<HTMLDivElement>(null);
  const scene = useRef({ fall() {}, grab(_y: number) {}, drag(_y: number) {} });

  useEffect(() => { try { setGoing(JSON.parse(localStorage.getItem(GOING) ?? "null")); } catch {} }, [now.day]);

  useEffect(() => {
    const c = canvas.current!, x = c.getContext("2d")!;
    const land = fromWest(spot.land), e = evening(day, spot.lat, spot.lon, land), gone = e.gone.getTime(), end = gone + 3 * MIN;
    const pos = (t: number) => position(new Date(t), spot.lat, spot.lon);
    // 지는 때가 가까우면 지금 해가 있는 자리에서, 아니면 지기 두 시간 반 전에서 시작한다
    const open = Date.now(), live = open > gone - 240 * MIN && open < gone - 5 * MIN, first = live ? open : gone - 150 * MIN;
    let t = first, frame = 0, held = 0, touched = false, isDone = false, isDusk = false;
    let w = 0, h = 0, base = 0, rest = 0, side = 0, wide = 0, near = 0, high = 0, close = 0;
    setDone(false); setDusk(false); setKept(false); setNote(""); setFar(e.point.km);

    const evenly = (t: number) => { const f = Math.min(1, Math.max(0, 1 - (gone - t) / (110 * MIN))); return f * f * (3 - 2 * f); };
    // 해가 내려갈수록 다가가 지평선의 땅이 크게 보인다. 가로는 wide에서 near, 세로는 high에서 close로.
    const zoom = (a: number, b: number, t: number) => a + (b - a) * evenly(t) ** 2;
    const X = (az: number) => rest + (az - e.az) * zoom(wide, near, t);
    const Y = (alt: number, when = t) => base - alt * zoom(high, close, when);

    function measure() {
      const r = devicePixelRatio || 1, text = (title.current!.nextElementSibling ?? title.current!).getBoundingClientRect().bottom - c.getBoundingClientRect().top;
      w = c.clientWidth; h = c.clientHeight; c.width = Math.round(w * r); c.height = Math.round(h * r); x.setTransform(r, 0, 0, r, 0, 0);
      // 키가 작은 휴대폰에서는 버튼이 수평선을 덮지 않게 수평선을 올린다
      base = Math.round(Math.min(h * 0.655, low.current!.offsetTop - 44)); side = w < 900 ? 70 : w * 0.2; rest = w < 900 ? w - 95 : w * 0.68;
      const from = pos(first);
      near = w / (w < 900 ? 50 : 110); wide = Math.min(near, (rest - side) / (e.az - from.az));
      high = Math.min(near * 3, (base - Math.max(h * 0.38, text + 62)) / from.alt);
      let top = 1;
      for (let a = Math.floor(e.az - rest / near); a <= e.az + (w - rest) / near; a++) top = Math.max(top, at(land, a).deg);
      close = Math.max(high, Math.min(near * 3, (base - text - 80) / top));
      draw();
    }

    function draw() {
      const f = evenly(t), sun = pos(t), sx = X(sun.az), sy = Y(sun.alt), ink = f > 0.5 ? DUSK.ink : NOON.ink;
      const fade = (from: number, to: number, colors: string[]) => { const g = x.createLinearGradient(0, from, 0, to); colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v)); return g; };
      const both = (k: "sky" | "sea") => NOON[k].map((v, i) => mix(v, DUSK[k][i], f));
      x.fillStyle = fade(0, base, both("sky")); x.fillRect(0, 0, w, base);
      x.globalAlpha = 0.45; x.strokeStyle = ink; x.lineWidth = 2; x.setLineDash([2, 7]); x.beginPath();
      for (let m = t; m <= gone; m += 4 * MIN) { const p = pos(m); x.lineTo(X(p.az), Y(p.alt)); }
      x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
      const glow = x.createRadialGradient(sx, sy, 0, sx, sy, 120);
      glow.addColorStop(0, "rgba(255,225,150,.9)"); glow.addColorStop(1, "rgba(255,210,122,0)");
      x.fillStyle = glow; x.fillRect(sx - 120, sy - 120, 240, 240);
      x.fillStyle = mix(NOON.sun, DUSK.sun, f); x.beginPath(); x.arc(sx, sy, R, 0, Math.PI * 2); x.fill();
      x.fillStyle = fade(base, h, both("sea")); x.fillRect(0, base, w, h - base);
      if (f > 0.15 && (t < gone - 8 * MIN ? !at(land, sun.az).km : !e.point.km)) {
        // 바다에 비친 해
        x.fillStyle = "#ffc46b";
        for (let i = 0; i < 9 && base + 14 + i * 8 < low.current!.offsetTop; i++) { x.globalAlpha = (0.8 - i * 0.08) * f; x.fillRect(sx - 38 + i * 3 + (i % 2) * 10, base + 8 + i * 8, 76 - i * 6, 3); }
        x.globalAlpha = 1;
      }
      const left = Math.floor(e.az - rest / zoom(wide, near, t)) - 1, right = Math.ceil(e.az + (w - rest) / zoom(wide, near, t)) + 1;
      for (const [band, from, to] of [[2, 8, Infinity], [1, 2, 8], [0, 0, 2]]) {
        x.fillStyle = mix(NOON.land[band], DUSK.land[band], f); x.beginPath(); x.moveTo(X(left), base + 1);
        for (let a = left; a <= right; a++) { const p = at(land, a); x.lineTo(X(a), p.km && p.km >= from && p.km < to ? Y(Math.max(p.deg, 0.3)) : base + 1); }
        x.lineTo(X(right), base + 1); x.fill();
      }
      if (t < gone) {
        const font = (size: number, weight: number) => `${weight} ${size}px "Pretendard Variable", Pretendard, system-ui`;
        x.fillStyle = NOON.ink; x.font = font(17, 800); // 해 둘레의 하늘은 저녁에도 밝다
        if (t === first) {
          const room = sx + R + 190 < w, tx = room ? sx + R + 12 : sx - R - 12; // 오른쪽이 좁으면 왼쪽에 적는다
          x.textAlign = room ? "left" : "right";
          x.fillText(`${live ? "지금 " : ""}${hm(new Date(t))}`, tx, sy - 4);
          x.font = font(15, 600); x.fillText("↓ 해를 끌어내려 보세요", tx, sy + 18);
        } else {
          // 내려가는 동안에는 손가락과 땅에 가리지 않게 해 위에 적는다
          x.textAlign = "center"; x.fillText(hm(new Date(t)), sx, sy - R - 10);
        }
      }
      handle.current!.style.transform = `translate(${sx - TOUCH / 2}px, ${sy - TOUCH / 2}px)`;
      if (isDusk !== f > 0.5) setDusk((isDusk = f > 0.5));
      if (isDone !== t >= gone) {
        // 해 버튼이 사라지면 키보드와 화면 낭독기가 자리를 잃으므로 결과로 옮긴다
        if (document.activeElement === handle.current) title.current!.focus({ preventScroll: true });
        setDone((isDone = t >= gone));
      }
    }

    const go = (to: number) => { t = Math.max(first, Math.min(end, to)); draw(); };
    function fall() {
      touched = true; cancelAnimationFrame(frame);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return go(end);
      const from = t, began = performance.now();
      const step = (n: number) => { const f = Math.min(1, Math.max(0, (n - began) / 2600)); go(from + (end - from) * f); if (f < 1) frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    }
    scene.current = {
      fall,
      grab(y) { touched = true; cancelAnimationFrame(frame); held = y - Y(pos(t).alt); },
      // 손가락 높이에 해가 오는 때를 찾는다
      drag(y) { let m = first; while (m < end && Y(pos(m).alt, m) < y - held) m += MIN / 2; go(m); },
    };
    measure();
    document.fonts.ready.then(draw);
    addEventListener("resize", measure);
    // 처음 연 사람이 가만히 있으면 저절로 한 번 진다
    const auto = turn ? 0 : setTimeout(() => { if (!touched && scrollY < 80 && !matchMedia("(prefers-reduced-motion: reduce)").matches) fall(); }, 4000);
    return () => { cancelAnimationFrame(frame); clearTimeout(auto); removeEventListener("resize", measure); };
  }, [spot.id, day, turn, going]);

  // 갈 날: 오늘 바다로 지면 오늘, 아니면 바다로 지는 첫날
  const ahead = nextSea(since(spot.days, gap), now.min);
  const when = ahead === undefined ? "" : ahead ? (ahead === 1 ? "내일" : dateText(addDays(now.day, ahead))) : "오늘";
  const trip = ahead === undefined ? null : plan(name, addDays(now.day, ahead), clock(Math.abs(since(spot.days, gap + ahead)[0])), spot.page);
  const word = late ? "내일" : "오늘";

  function keep() {
    const to = { id: spot.id, day: addDays(now.day, ahead!) };
    try { localStorage.setItem(GOING, JSON.stringify(to)); setNote("다음에 열면 맨 위에 며칠 남았는지 보입니다."); } catch { setNote(""); }
    setKept(true);
  }
  const drop = () => { setGoing(null); try { localStorage.removeItem(GOING); } catch {} };

  const to = going && going.day >= now.day ? places.find((p) => p.id === going.id) : null;
  const left = to ? daysBetween(now.day, going!.day) : 0;
  return (
    <section className={`fall${dusk ? " dusk" : ""}`}>
      <canvas ref={canvas} aria-hidden="true" onClick={() => scene.current.fall()} />
      <button ref={handle} className="sun" hidden={done} aria-label="해를 끌어내리기"
        onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); scene.current.grab(ev.clientY); }}
        onPointerMove={(ev) => { if (ev.currentTarget.hasPointerCapture(ev.pointerId)) scene.current.drag(ev.clientY); }}
        onPointerUp={() => scene.current.fall()} onClick={() => scene.current.fall()} />
      <div className="top">
        {to && <p className="going"><a href={dayUrl(to.page, going!.day)}><b>{short(to.name)}</b> 가는 날 <span>{left ? `${left}일 남음` : `오늘 ${clock(Math.abs(since(to.days, gap)[0]))}`}</span></a><button className="drop" aria-label={`${short(to.name)} 가는 날 지우기`} onClick={drop}>×</button></p>}
        <p><a href={spot.url}>AI가 노을 명소로 {spot.count}번 말한 곳</a></p>
        <h1 ref={title} tabIndex={-1} aria-live="polite">{!done ? <>{name}, {word} 해가<br />바다로 질까요?</> : late ? <>{name}, 내일은<br />{far ? "땅 뒤로" : "바다로"} 져요</> : <>{name}, 해가<br />{far ? "땅 뒤로" : "바다로"} 졌어요</>}</h1>
        {!done ? <p>AI가 말한 노을 명소를 지형으로 확인해요</p> : <p>{far ? <>{far}km 앞 땅에 가립니다.<br />{ahead === undefined ? "일 년 내내 그렇습니다." : seaFrom(since(spot.days, gap), ahead, when)}</> : `${word} ${clock(Math.abs(since(spot.days, gap + late)[0]))}, 앞을 가리는 땅이 없습니다.`}</p>}
      </div>
      <div className="low" ref={low}>
        <div className={`act${done ? "" : " later"}`}>
          {!trip ? <button onClick={() => setPick({ id: order[0].id, turn: turn + 1 })}><span>{short(order[0].name)} 보기</span></button>
            : kept ? <a href={trip.file} download="haegajyeo.ics"><span>달력에 담기</span></a>
            : <button onClick={keep}><span>{when}{ahead! > 1 && "에"} 갈래요</span></button>}
          {trip && <button onClick={async () => setNote(await share(trip.text))}>친구에게 보내기</button>}
        </div>
        <p role="status">{note}</p>
        <div className="names" role="group" aria-label="AI가 말한 곳">
          {order.map((p) => <button key={p.id} aria-pressed={p.id === spot.id} onClick={(ev) => { ev.currentTarget.scrollIntoView({ block: "nearest", inline: "center" }); setPick({ id: p.id, turn: turn + 1 }); }}>{short(p.name)}</button>)}
        </div>
        <p className="source">{source}</p>
      </div>
    </section>
  );
}
