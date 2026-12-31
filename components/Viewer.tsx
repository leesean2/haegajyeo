"use client";
import { useEffect, useRef, useState } from "react";
import Scene, { type Spot } from "./Scene.tsx";
import { coords, found, fromHash, searchUrl, type Found } from "../lib/find.ts";
import { AZ, horizon, sampler, tileUrl } from "../lib/terrain.ts";
import { ABROAD, HEIGHT_FAILED, HEIGHT_LOADING, HEIGHT_SLOW, LOCATING, LOCATION_DENIED, NO_LOCATION, SEARCH_EMPTY, SEARCH_FAILED, SEARCH_SLOW, SEARCHING } from "../lib/notices.ts";
import { inKorea } from "../lib/view.ts";

const SAVED = "haegajyeo.places";

const browserHeight = () => sampler(async (z, x, y) => {
  const res = await fetch(tileUrl(z, x, y), { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(String(res.status));
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none" });
  const c = new OffscreenCanvas(256, 256).getContext("2d")!;
  c.drawImage(bmp, 0, 0);
  return { data: c.getImageData(0, 0, 256, 256).data, channels: 4 };
});

/** 장소 찾기와 그 장소의 화면. 첫 화면에는 spot이 없어, 찾은 뒤에 그 장소를 보여 준다. */
export default function Viewer({ spot: first, date }: { spot?: Spot; date: string }) {
  const [spot, setSpot] = useState(first);
  const [findNote, setFindNote] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[]>([]);
  const [saved, setSaved] = useState<Found[]>([]);
  const asked = useRef(0); // 늦게 온 답이 새로 고른 곳을 덮지 않게
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLElement>(null);

  useEffect(() => {
    try { setSaved(JSON.parse(localStorage.getItem(SAVED) ?? "[]")); } catch {}
    const shared = fromHash(location.hash);
    if (shared) { box.current!.scrollIntoView(); show(shared, false); }
  }, []);
  useEffect(() => { if (spot !== first) view.current!.scrollIntoView(); }, [spot]);

  const keep = (list: Found[]) => { setSaved(list); try { localStorage.setItem(SAVED, JSON.stringify(list)); } catch {} };
  const home = () => { asked.current++; setSpot(first); setFindNote(""); scrollTo(0, 0); };

  // 고른 곳의 수평선을 휴대폰에서 바로 계산한다. picked가 없으면 지금 내 위치다.
  async function compute(name: string, lat: number, lon: number, picked?: Found) {
    const mine = ++asked.current;
    setFindNote(HEIGHT_LOADING);
    const slow = setTimeout(() => mine === asked.current && setFindNote(HEIGHT_SLOW), 6000);
    try {
      const height = browserHeight();
      const got = await horizon(lat, lon, AZ, height, picked?.ele ?? (await height(lat, lon, 14)));
      if (mine !== asked.current) return false;
      setSpot({ id: "", name, lat, lon, rows: got.map((p) => [p.deg, p.km, p.m]), picked });
      setFindNote("");
      return true;
    } catch {
      if (mine === asked.current) setFindNote(HEIGHT_FAILED);
      return false;
    } finally { clearTimeout(slow); }
  }

  async function show(f: Found, remember = true) {
    // 높이를 받지 못하면 다시 누를 수 있게 목록을 남긴다
    if (!(await compute(f.name, f.lat, f.lon, f))) return;
    setResults([]);
    if (remember) {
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
    setResults([]); setFindNote(SEARCHING);
    const slow = setTimeout(() => mine === asked.current && setFindNote(SEARCH_SLOW), 6000);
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
      setFindNote(list.length ? "" : SEARCH_EMPTY);
    } catch {
      if (mine === asked.current) setFindNote(SEARCH_FAILED);
    } finally { clearTimeout(slow); }
  }

  function here() {
    if (!navigator.geolocation) return setFindNote(NO_LOCATION);
    const mine = ++asked.current;
    setFindNote(LOCATING);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (mine !== asked.current) return;
      if (!inKorea(coords.latitude, coords.longitude)) return setFindNote(ABROAD);
      compute("지금 내 위치", coords.latitude, coords.longitude);
    }, () => mine === asked.current && setFindNote(LOCATION_DENIED), { timeout: 15_000 });
  }

  const finder = (
    <div className="finder" ref={box}>
      <h2>가려는 곳 찾기</h2>
      <form className="find" onSubmit={search}>
        <input type="search" value={query} maxLength={40} onChange={(ev) => setQuery(ev.target.value)} placeholder="산, 바닷가 이름 (예: 천왕봉)" aria-label="해를 볼 곳 이름" />
        <button className="secondary">찾기</button>
      </form>
      <p className="meta status" role="status">{findNote}</p>
      {results.length > 0 && <ul className="found">
        {results.map((f) => <li key={`${f.lat},${f.lon}`}><button onClick={() => show(f)}><b>{f.name}</b> <span>{f.where}{f.ele ? ` · ${Math.round(f.ele)}m` : ""}</span></button></li>)}
      </ul>}
      {saved.length > 0 && <p className="crumb saved">내 장소 {saved.map((f) => <span key={`${f.lat},${f.lon}`}><button className="text" onClick={() => show(f)}>{f.name}</button><button className="drop" aria-label={`${f.name} 지우기`} onClick={() => keep(saved.filter((x) => x !== f))}>×</button></span>)}</p>}
      <button className="text" onClick={here}>지금 내 위치에서 보기</button>
      {first && spot !== first && <button className="text" onClick={home}>{first.name}(으)로 돌아가기</button>}
    </div>
  );
  if (first) return <section className="viewer" ref={view}><Scene spot={spot!} date={date}>{finder}</Scene></section>;
  return <>{finder}{spot && <section className="viewer" ref={view}><Scene spot={spot} date={date} title="h2" /></section>}</>;
}
