// 한 장소, 한 날의 판정. 화면과 빌드가 함께 쓴다.
import { appear, sunset, vanish, position } from "./sun.ts";
import { kind, type Point } from "./terrain.ts";

export const points = (rows: number[][]): Point[] => rows.map(([deg, km, m], i) => ({ az: i, deg, km, m }));
export const at = (p: Point[], az: number) => p[((Math.round(az) % 360) + 360) % 360];

export function evening(day: string, lat: number, lon: number, profile: Point[]) {
  const set = sunset(day, lat, lon);
  const gone = vanish(day, lat, lon, (az) => Math.max(at(profile, az).deg, 0));
  const az = position(gone, lat, lon).az;
  const p = at(profile, az);
  return { set: set.time, gone, az, point: p, kind: kind(p) };
}

/** 해돋이. set은 지형이 없을 때의 시각, gone은 실제로 보이기 시작하는 시각이다. */
export function morning(day: string, lat: number, lon: number, profile: Point[]) {
  const set = appear(day, lat, lon, () => 0);
  // 산꼭대기에서는 지평선이 눈높이보다 낮아 먼저 뜨므로 음수를 그대로 둔다
  const gone = appear(day, lat, lon, (az) => at(profile, az).deg);
  const az = position(gone, lat, lon).az;
  const p = at(profile, az);
  return { set, gone, az, point: p, kind: kind(p) };
}

export const RISE = { "바다": "바다에서", "낮은 땅": "낮은 땅 너머에서", "산·섬": "산·섬 위로" } as const;

export const newYearDay = (now: string) => (now.slice(5) === "01-01" ? now : `${+now.slice(0, 4) + 1}-01-01`);
/** 오늘(KST) 해가 이미 지거나 떴으면 내일 날짜. now는 지금 시각(밀리초)이다. */
export const upcoming = (today: string, now: number, gone: (day: string) => Date) =>
  gone(today).getTime() >= now ? today : new Date(Date.parse(`${today}T12:00:00+09:00`) + 864e5).toISOString().slice(0, 10);

export const WHERE = { "바다": "바다로", "낮은 땅": "낮은 땅 너머로", "산·섬": "산·섬 뒤로" } as const;

/** 고른 달의 15일. 이미 지났으면 내년이다. month 0은 오늘. */
export function dayOf(now: string, month: number) {
  if (!month) return now;
  const day = `${now.slice(0, 4)}-${String(month).padStart(2, "0")}-15`;
  return day < now ? `${+now.slice(0, 4) + 1}${day.slice(4)}` : day;
}

// 시각을 KST로 보여 주고 해 지는 방위도 국내 기준이라 국내만 받는다.
export const inKorea = (lat: number, lon: number) => lat >= 33 && lat <= 38.7 && lon >= 124.5 && lon <= 131.9;

/** 올해 달마다 15일의 판정 */
export const months = (year: number, lat: number, lon: number, profile: Point[], rise = false) =>
  Array.from({ length: 12 }, (_, i) => (rise ? morning : evening)(`${year}-${String(i + 1).padStart(2, "0")}-15`, lat, lon, profile).kind);

export function seaText(kinds: string[], rise = false) {
  const [to, verb] = rise ? ["바다에서", "뜹니다"] : ["바다로", "집니다"];
  const adj = rise ? "뜨는" : "지는";
  const sea = kinds.flatMap((k, i) => (k === "바다" ? [i + 1] : []));
  if (sea.length === 12) return `일 년 내내 ${to} ${verb}.`;
  if (!sea.length) return `달마다 15일을 보면, ${to} ${adj} 달이 없습니다.`;
  if (sea.length > 8) return `달마다 15일을 보면, ${kinds.flatMap((k, i) => (k === "바다" ? [] : [i + 1])).join(", ")}월만 빼고 ${to} ${verb}.`;
  return `달마다 15일을 보면, ${to} ${adj} 달은 ${sea.join(", ")}월입니다.`;
}

/** 하루 일정 하나짜리 .ics. 지거나 뜨기 30분 전에 시작한다. */
export function ics(title: string, gone: Date, url: string) {
  const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//haegajyeo//KO", "BEGIN:VEVENT", `UID:${f(gone)}-${encodeURIComponent(title)}@haegajyeo`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(new Date(gone.getTime() - 30 * 60_000))}`, `DTEND:${f(gone)}`, `SUMMARY:${title}`, `DESCRIPTION:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
