// 한 장소, 한 날의 판정. 화면과 빌드가 함께 쓴다.
import { appear, sunset, vanish, position } from "./sun.ts";
import { kind, type Point } from "./terrain.ts";

export const points = (rows: number[][]): Point[] => rows.map(([deg, km, m], i) => ({ az: i, deg, km, m }));
export const at = (p: Point[], az: number) => p[((Math.round(az) % 360) + 360) % 360];

const degs = (p: Point[]) => p.map((x) => x.deg);
// 바다 수평선이 눈높이보다 조금 낮아도 해넘이는 0도에서 센다
const hides = (day: string, lat: number, lon: number, p: Point[]) => vanish(day, lat, lon, (az) => Math.max(at(p, az).deg, 0), Math.max(0, ...degs(p)));
// 산꼭대기에서는 지평선이 눈높이보다 낮아 먼저 뜨므로 음수를 그대로 둔다
const shows = (day: string, lat: number, lon: number, p: Point[]) => appear(day, lat, lon, (az) => at(p, az).deg, Math.min(...degs(p)));

export function evening(day: string, lat: number, lon: number, profile: Point[]) {
  const set = sunset(day, lat, lon);
  const gone = hides(day, lat, lon, profile);
  const az = position(gone, lat, lon).az;
  const p = at(profile, az);
  return { set: set.time, gone, az, point: p, kind: kind(p) };
}

/** 해돋이. set은 지형이 없을 때의 시각, gone은 실제로 보이기 시작하는 시각이다. */
export function morning(day: string, lat: number, lon: number, profile: Point[]) {
  const set = appear(day, lat, lon, () => 0, 0);
  const gone = shows(day, lat, lon, profile);
  const az = position(gone, lat, lon).az;
  const p = at(profile, az);
  return { set, gone, az, point: p, kind: kind(p) };
}

/** 지금 떠 있는 해와 오늘 지는 자리를 한 화면에 담는 가운데 방위와 폭. 양옆 70px은 해와 시각을 적을 자리다. */
export function frame(sun: number, set: number, width: number, span: number) {
  const gap = (set - sun + 360) % 360;
  const wide = Math.min(180, Math.max(span, (gap * width) / (width - 140)));
  // 여름 아침처럼 다 담지 못하면 지는 자리를 남긴다
  return { gap, span: wide, center: (set - Math.min(gap / 2, wide * (0.5 - 70 / width)) + 360) % 360 };
}

// 저녁 하늘(위에서 아래), 바다, 땅(가까운 것부터). 첫 화면과 장소 화면이 같은 색을 쓴다.
export const DUSK = { sky: ["#3b1723", "#7d2c3a", "#d65f4f", "#ffb45e"], sea: ["#93414c", "#14181c"], land: ["#1a1018", "#4a2230", "#84404a"], sun: "#ffcf5c", ink: "#fff3dc" };

export const RISE = { "바다": "바다에서", "낮은 땅": "낮은 땅 너머에서", "산·섬": "산·섬 위로" } as const;

export const newYearDay = (now: string) => (now.slice(5) === "01-01" ? now : `${+now.slice(0, 4) + 1}-01-01`);
/** 12월과 1월 1일에는 새해 첫 해를 먼저 알린다 */
export const newYear = (now: string) => now.slice(5, 7) === "12" || now.endsWith("01-01");
/** 며칠 뒤 해돋이를 알릴지. up은 오늘 해가 뜨는 시각(KST 0시부터 센 분)이다. */
export const nextRise = (now: { day: string; min: number }, up: number) => Math.max(up < now.min ? 1 : 0, newYear(now.day) ? daysBetween(now.day, newYearDay(now.day)) : 0);
/** 오늘(KST) 해가 이미 지거나 떴으면 내일 날짜. now는 지금 시각(밀리초)이다. */
export const upcoming = (today: string, now: number, gone: (day: string) => Date) =>
  gone(today).getTime() >= now ? today : new Date(Date.parse(`${today}T12:00:00+09:00`) + 864e5).toISOString().slice(0, 10);

export const WHERE = { "바다": "바다로", "낮은 땅": "낮은 땅 너머로", "산·섬": "산·섬 뒤로" } as const;

// 시각을 KST로 보여 주고 해 지는 방위도 국내 기준이라 국내만 받는다.
export const inKorea = (lat: number, lon: number) => lat >= 33 && lat <= 38.7 && lon >= 124.5 && lon <= 131.9;

/** n일 뒤 날짜 */
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

/** from부터 365일. 값은 그날 해가 지거나 뜨는 시각(KST 0시부터 센 분)이고, 땅에 가리는 날은 음수다. */
export function year(from: string, lat: number, lon: number, profile: Point[], rise = false) {
  return Array.from({ length: 365 }, (_, i) => {
    const day = addDays(from, i);
    const t = (rise ? shows : hides)(day, lat, lon, profile);
    const min = (t.getTime() - Date.parse(`${day}T00:00:00+09:00`)) / 60_000;
    return at(profile, position(t, lat, lon).az).km ? -min : min;
  });
}

/** 며칠 전에 만든 365일을 오늘부터로 돌린다. 끝에 모자란 며칠은 한 해 전 같은 날로 채운다. */
export const since = (days: number[], n: number) => { const k = ((n % 365) + 365) % 365; return [...days.slice(k), ...days.slice(0, k)]; };

/** 바다로 지거나 바다에서 뜨는 날이 이어지는 구간들 */
export function seaRuns(days: number[]) {
  const runs: { start: number; end: number }[] = [];
  days.forEach((d, i) => { if (d < 0) return; if (days[i - 1] > 0) runs.at(-1)!.end = i; else runs.push({ start: i, end: i }); });
  return runs;
}

/** 주소에 담긴 "0219"를 오늘부터 1년 안의 날짜로. 없는 날짜면 null. */
export function dayFrom(mmdd: string | null, now: string) {
  if (!/^\d{4}$/.test(mmdd ?? "")) return null;
  for (const y of [+now.slice(0, 4), +now.slice(0, 4) + 1]) {
    const day = `${y}-${mmdd!.slice(0, 2)}-${mmdd!.slice(2)}`, t = new Date(`${day}T00:00:00Z`);
    if (!isNaN(+t) && t.toISOString().slice(0, 10) === day && day >= now && daysBetween(now, day) < 365) return day;
  }
  return null;
}

/** 0시부터 센 분을 "07:39"로 */
export const clock = (min: number) => [Math.floor(min / 60), min % 60].map((n) => String(n).padStart(2, "0")).join(":");
export const short = (name: string) => name.replace(/(해수욕장|해변)$/, "");

/** 장소들을 그날 바다로 지는 곳, 기다릴 곳, 기다려도 안 되는 곳으로 나눈다. gap은 days의 첫날부터 오늘까지, min은 지금 시각(0시부터 센 분)이다. 모든 곳의 해가 지고 나면 내일(late) 것을 본다. */
export function split<T extends { days: number[] }>(places: T[], gap: number, min: number) {
  const late = places.every((p) => Math.abs(since(p.days, gap)[0]) < min) ? 1 : 0;
  const list = places.map((p) => { const days = since(p.days, gap + late); return { ...p, min: days[0], next: seaRuns(days)[0]?.start as number | undefined }; });
  return { late, sea: list.filter((p) => p.next === 0), wait: list.filter((p) => p.next).sort((a, b) => a.next! - b.next!), never: list.filter((p) => p.next === undefined) };
}
/** 앞으로 바다로 지는 첫날이 며칠 뒤인지. 오늘 이미 졌으면 내일부터 센다. */
export const nextSea = (days: number[], min: number) => { const i = days.findIndex((d, i) => d > 0 && (i > 0 || d >= min)); return i < 0 ? undefined : i; };

// 해가 지는 쪽의 지형만 화면으로 보낸다. 360도를 다 보내면 첫 HTML이 무거워진다.
const WEST = 150;
export const west = (rows: number[][]) => rows.slice(WEST, 341).map(([deg, km]) => [deg, km]);
export const fromWest = (land: number[][]) => points(Array.from({ length: 360 }, (_, i) => [...(land[i - WEST] ?? [0, 0]), 0]));

export const dateText = (day: string) => `${+day.slice(5, 7)}월 ${+day.slice(8)}일`;

/** 장소 화면의 큰 문장. 강조할 앞부분과 나머지를 나눠 준다. */
export function headline(days: number[], first: string, rise = false): [string, string] {
  const sea = rise ? "해가 바다에서 떠요" : "해가 바다로 져요", run = seaRuns(days)[0];
  if (!run) return ["일 년 내내", rise ? "해가 땅 위로 떠요" : "해가 땅 뒤로 져요"];
  const { start, end } = run;
  if (end - start === days.length - 1) return ["일 년 내내", sea];
  if (!start) return [end ? `${dateText(addDays(first, end))}까지` : dateText(first), sea];
  return [`${dateText(addDays(first, start))}${end - start >= 6 ? "부터" : ""}`, sea];
}

/** 첫 화면의 "언제부터 바다로" 한 줄. headline처럼, 일주일이 안 이어지면 "부터"라고 하지 않는다. ahead는 days에서 며칠 뒤인지다. */
export const seaFrom = (days: number[], ahead: number, when: string) =>
  `${when}${(seaRuns(days.slice(ahead))[0]?.end ?? 0) >= 6 ? "부터는" : when === "내일" ? "은" : "에는"} 바다로 집니다.`;

export const seaText = (days: number[], rise = false) => {
  const n = days.filter((d) => d > 0).length, sea = rise ? "바다에서 뜹니다" : "바다로 집니다";
  return n === days.length ? `앞으로 1년 내내 해가 ${sea}.` : n ? `앞으로 1년 중 ${n}일은 해가 ${sea}.` : `앞으로 1년 동안 해가 ${rise ? "바다에서 뜨는" : "바다로 지는"} 날이 없습니다.`;
};

/** 측정 주 7일 가운데 해가 바다로 지는 날 수 */
export const seaInWeek = (week: string, lat: number, lon: number, profile: Point[]) =>
  Array.from({ length: 7 }, (_, i) => evening(addDays(week, i), lat, lon, profile).kind).filter((k) => k === "바다").length;

/** AI가 노을 명소로 말한 주에 정말 해가 바다로 지는지. seas는 말한 때마다 그 주에 바다로 지는 날 수다. */
export function tally(seas: number[]) {
  const n = seas.length, land = seas.filter((s) => !s).length;
  const of = n === 1 ? "말한 주에는" : land === n || !land ? `말한 ${n}번 모두, 그 주에는` : `말한 ${n}번 중 ${land}번은, 그 주에`;
  return `${of} 해가 ${land ? "땅 뒤로" : "바다로"} 지는 곳이었습니다.`;
}
export const seaLabel = (sea: number) => (sea === 7 ? "바다로" : sea ? `${sea}일만 바다로` : "땅 뒤로");

/** AI가 노을을 말한 곳들에서 찾은 사실. full은 일 년 내내 바다로 지는 곳의 수다. */
export const finding = (full: number, total: number) =>
  full === total ? `${total}곳 모두 일 년 내내 해가 바다로 집니다.` : full ? `일 년 내내 바다로 지는 곳은 ${full}곳뿐입니다.` : "일 년 내내 바다로 지는 곳은 한 곳도 없습니다.";

/** 하루 일정 하나짜리 .ics. 지거나 뜨기 30분 전에 시작한다. */
export function ics(title: string, gone: Date, url: string, stamp = new Date()) {
  // 받은 링크의 장소 이름이 줄바꿈으로 달력 항목을 끼워 넣지 못하게 한다
  const t = (s: string) => s.replace(/[\r\n]+/g, " ").replace(/[\\;,]/g, "\\$&");
  const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//haegajyeo//KO", "BEGIN:VEVENT", `UID:${f(gone)}-${encodeURIComponent(title)}@haegajyeo`, `DTSTAMP:${f(stamp)}`,
    `DTSTART:${f(new Date(gone.getTime() - 30 * 60_000))}`, `DTEND:${f(gone)}`, `SUMMARY:${t(title)}`, `DESCRIPTION:${t(url)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t(title)}`, "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/** 그 장소의 그날이 열리는 주소 */
export const dayUrl = (page: string, day: string) => `${page}#d=${day.slice(5).replace("-", "")}`;
/** 한 장소의 하루를 달력 파일과 보낼 글로 */
export function plan(name: string, day: string, time: string, page: string) {
  const url = dayUrl(page, day), gone = new Date(`${day}T${time.padStart(5, "0")}:00+09:00`);
  return {
    text: `${name}, ${dateText(day)} ${time}에 해가 바다로 져요. ${url}`,
    file: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics(`${name} 해넘이 (바다로)`, gone, url, gone))}`,
  };
}
