// 한 장소, 한 날의 판정. 화면과 빌드가 함께 쓴다.
import { sunset, vanish, position } from "./sun.ts";
import { kind, type Point } from "./terrain.ts";

export const points = (rows: number[][]): Point[] => rows.map(([deg, km, m], i) => ({ az: 200 + i, deg, km, m }));
export const at = (p: Point[], az: number) => p[Math.max(0, Math.min(p.length - 1, Math.round(az) - p[0].az))];

export function evening(day: string, lat: number, lon: number, profile: Point[]) {
  const set = sunset(day, lat, lon);
  const gone = vanish(day, lat, lon, (az) => Math.max(at(profile, az).deg, 0));
  const az = position(gone, lat, lon).az;
  const p = at(profile, az);
  return { set: set.time, gone, az, point: p, kind: kind(p) };
}

export const WHERE = { "바다": "바다로", "낮은 땅": "낮은 땅 너머로", "산·섬": "산·섬 뒤로" } as const;

/** 올해 달마다 15일의 판정 */
export const months = (year: number, lat: number, lon: number, profile: Point[]) =>
  Array.from({ length: 12 }, (_, i) => evening(`${year}-${String(i + 1).padStart(2, "0")}-15`, lat, lon, profile).kind);

export function seaText(kinds: string[]) {
  const sea = kinds.flatMap((k, i) => (k === "바다" ? [i + 1] : []));
  if (sea.length === 12) return "일 년 내내 바다로 집니다.";
  if (!sea.length) return "달마다 15일을 보면, 바다로 지는 달이 없습니다.";
  if (sea.length > 8) return `달마다 15일을 보면, ${kinds.flatMap((k, i) => (k === "바다" ? [] : [i + 1])).join(", ")}월만 빼고 바다로 집니다.`;
  return `달마다 15일을 보면, 바다로 지는 달은 ${sea.join(", ")}월입니다.`;
}

/** 하루 일정 하나짜리 .ics. 지기 30분 전에 시작한다. */
export function ics(title: string, gone: Date, url: string) {
  const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//haegajyeo//KO", "BEGIN:VEVENT", `UID:${f(gone)}-${encodeURIComponent(title)}@haegajyeo`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(new Date(gone.getTime() - 30 * 60_000))}`, `DTEND:${f(gone)}`, `SUMMARY:${title}`, `DESCRIPTION:${url}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
