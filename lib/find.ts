// 사용자가 해를 볼 곳을 직접 고른다. 이름 검색은 OpenStreetMap(Nominatim), 누를 때만 한 번 묻는다.
import { inKorea } from "./view.ts";

export type Found = { name: string; where: string; lat: number; lon: number; ele?: number };
type Row = { name?: string; type: string; lat: string; lon: string; display_name: string; extratags?: { ele?: string } | null };

export const searchUrl = (q: string) => `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=20&countrycodes=kr&extratags=1&accept-language=ko&q=${encodeURIComponent(q)}`;

/** 같은 이름의 산이 많아, 산을 높은 순으로 먼저 놓고 어느 고장인지 함께 보여 준다. */
export function found(rows: Row[]): Found[] {
  const list = rows.map((r) => {
    const ele = parseFloat(r.extratags?.ele ?? "");
    const where = r.display_name.split(", ").slice(1).filter((s) => s !== "대한민국" && !/^\d/.test(s)).slice(0, 3).join(" ");
    return { peak: r.type === "peak", f: { name: r.name || r.display_name.split(",")[0], where, lat: +r.lat, lon: +r.lon, ...(ele > 0 && { ele }) } as Found };
  }).filter(({ f }) => inKorea(f.lat, f.lon));
  list.sort((a, b) => +b.peak - +a.peak || (b.f.ele ?? 0) - (a.f.ele ?? 0));
  const seen = new Set<string>();
  return list.map((x) => x.f).filter((f) => !seen.has(f.name + f.where) && seen.add(f.name + f.where)).slice(0, 6);
}

/** "37.65, 126.97"처럼 적으면 검색 없이 그 자리를 쓴다. */
export function coords(q: string): Found | null {
  const m = q.match(/^\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*$/);
  return m && inKorea(+m[1], +m[2]) ? { name: q.trim(), where: "", lat: +m[1], lon: +m[2] } : null;
}

export const toHash = (s: { name: string; lat: number; lon: number; ele?: number }) =>
  `at=${s.lat.toFixed(5)},${s.lon.toFixed(5)},${Math.round(s.ele ?? 0)},${encodeURIComponent(s.name)}`;

/** 받은 주소의 장소. 국내 좌표가 아니면 버린다. */
export function fromHash(hash: string): Found | null {
  const [lat, lon, ele, ...name] = new URLSearchParams(hash.slice(1)).get("at")?.split(",") ?? [];
  if (!name.length || !inKorea(+lat, +lon)) return null;
  return { name: name.join(",").slice(0, 30), where: "", lat: +lat, lon: +lon, ...(+ele > 0 && +ele < 2000 && { ele: +ele }) };
}
