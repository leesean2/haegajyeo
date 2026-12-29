import { test } from "node:test";
import assert from "node:assert/strict";
import { ease, heading, hm, sunset, trueNorth, appear, vanish } from "../lib/sun.ts";
import { AZ, horizon, kind } from "../lib/terrain.ts";
import { at, dayOf, inKorea, morning, newYearDay, points, upcoming, seaText } from "../lib/view.ts";
import { about, quote, SUNSET } from "../lib/claims.ts";
import { coords, found, fromHash, toHash } from "../lib/find.ts";

test("서울 동지 무렵 해는 17시 20분 안팎에 남서쪽으로 진다", () => {
  const s = sunset("2026-12-29", 37.5665, 126.978);
  assert.ok(Math.abs(s.time.getTime() - Date.parse("2026-12-29T17:23:00+09:00")) < 4 * 60_000, hm(s.time));
  assert.ok(Math.abs(s.az - 241) < 2, String(s.az));
});

test("여름에는 북서쪽으로 진다", () => {
  assert.ok(Math.abs(sunset("2027-06-21", 37.5665, 126.978).az - 302) < 2);
});

test("산이 있으면 해는 지기 전에 가려진다", () => {
  const flat = vanish("2026-12-29", 37.5665, 126.978, () => 0);
  const hill = vanish("2026-12-29", 37.5665, 126.978, () => 8);
  assert.ok(flat.getTime() - hill.getTime() > 30 * 60_000);
});

test("세워 든 휴대폰의 방향", () => {
  assert.equal(Math.round(heading(0, 90, 0)), 0);
  assert.equal(Math.round(heading(90, 90, 0)), 270);
  assert.equal(Math.round(heading(90, 0, 0)), 270); // 눕혀 들면 alpha만 쓴다
});

test("수평선: 서쪽의 높은 땅은 산으로, 물만 있으면 바다로", async () => {
  const sea = await horizon(36, 126, [270], async () => -20);
  assert.equal(kind(sea[0]), "바다");
  const hill = await horizon(36, 126, [270], async (_lat, lon) => (lon < 125.96 ? 300 : 0));
  assert.equal(kind(hill[0]), "산·섬");
  assert.ok(hill[0].deg > 3 && hill[0].km < 6, JSON.stringify(hill[0]));
});

test("바다로 지는 달을 말로", () => {
  const k = Array(12).fill("바다"); k[10] = "산·섬";
  assert.equal(seaText(k), "달마다 15일을 보면, 11월만 빼고 바다로 집니다.");
  assert.equal(seaText(Array(12).fill("산·섬")), "달마다 15일을 보면, 바다로 지는 달이 없습니다.");
});

test("AI 문장에서 노을을 찾고 링크를 지운다", () => {
  assert.ok(SUNSET.test("해 질 무렵 풍경") && SUNSET.test("서해 낙조") && !SUNSET.test("일출 명소"));
  assert.ok(!SUNSET.test("마음이 편안해지는 곳") && !SUNSET.test("혼잡해질 수 있어요") && SUNSET.test("해질녘") && SUNSET.test("섬 너머로 해지는 모습"));
  assert.equal(quote("- **꽃지** 낙조 ([a.com](https://a.com/x))[3]"), "꽃지 낙조");
});

test("다른 곳을 두고 한 노을 말은 붙이지 않는다", () => {
  const all = ["만리포", "송도해수욕장", "을왕리", "격포해수욕장", "꽃지"].map((a) => ({ id: a, alias: [a] }));
  const who = (line: string) => all.filter((p) => about(line, p, all)).map((p) => p.id);
  assert.deepEqual(who("노을이 매력적인 만리포 해수욕장, 편의시설이 많은 송도해수욕장 등이 대표적입니다."), ["만리포"]);
  assert.deepEqual(who("인근 을왕리해수욕장에 비해 조용하고 낙조가 아름다움"), []);
  assert.deepEqual(who("태안은 꽃지의 노을 과 만리포의 바다 풍경이 좋아요."), ["꽃지"]);
  assert.deepEqual(who("부안 격포해수욕장 : 국립공원 안에 있고, 낙조를 즐길 수 있습니다."), ["격포해수욕장"]);
  assert.deepEqual(who("태안 꽃지·만리포 : 서해 일몰이 좋은 곳"), ["만리포", "꽃지"]);
});

test("지난 날짜는 고르지 않고, 국내 위치만 받는다", () => {
  assert.equal(dayOf("2026-12-29", 0), "2026-12-29");
  assert.equal(dayOf("2026-12-29", 12), "2027-12-15");
  assert.equal(dayOf("2026-12-01", 12), "2026-12-15");
  assert.equal(dayOf("2026-12-29", 6), "2027-06-15");
  assert.ok(inKorea(37.5665, 126.978) && inKorea(33.25, 126.56) && !inKorea(35.68, 139.76));
});

test("지평선은 사방을 빠짐없이 갖고, 북쪽에서 이어진다", () => {
  const p = points(AZ.map((a) => [a, 0, 0]));
  assert.equal(p.length, 360);
  assert.equal(at(p, -1).deg, 359);
  assert.equal(at(p, 360.2).deg, 0);
  assert.equal(at(p, 241).deg, 241);
});

test("자석 북쪽 값은 실제 북쪽보다 8.5도 크다", () => {
  assert.equal(trueNorth(249.5), 241);
  assert.equal(trueNorth(3), 354.5);
});

test("나침반 떨림은 줄이고, 북쪽을 넘을 때 짧은 쪽으로 돈다", () => {
  assert.equal(ease(100, 110), 102.5);
  assert.equal(ease(359, 3), 0);
  assert.equal(ease(1, 357), 0);
});

test("서울 1월 1일 해는 07시 47분 안팎에 남동쪽에서 뜬다", () => {
  const t = appear("2027-01-01", 37.5665, 126.978, () => 0);
  assert.ok(Math.abs(t.getTime() - Date.parse("2027-01-01T07:47:00+09:00")) < 4 * 60_000, hm(t));
});

test("동쪽에 산이 있으면 늦게 뜨고, 산꼭대기에서는 먼저 뜬다", () => {
  const flat = morning("2027-01-01", 37.5665, 126.978, points(AZ.map(() => [0, 0, 0])));
  const hill = morning("2027-01-01", 37.5665, 126.978, points(AZ.map(() => [5, 3, 400])));
  const peak = morning("2027-01-01", 37.5665, 126.978, points(AZ.map(() => [-1, 0, 0])));
  assert.equal(hill.kind, "산·섬");
  assert.ok(hill.gone.getTime() - flat.gone.getTime() > 25 * 60_000);
  assert.ok(peak.gone < flat.gone);
});

test("새해 첫날과 다음 해돋이 날짜", () => {
  assert.equal(newYearDay("2026-12-29"), "2027-01-01");
  assert.equal(newYearDay("2027-01-01"), "2027-01-01");
  assert.equal(newYearDay("2027-01-02"), "2028-01-01");
  const at = (day: string) => new Date(`${day}T17:30:00+09:00`);
  assert.equal(upcoming("2026-12-31", Date.parse("2026-12-31T17:00:00+09:00"), at), "2026-12-31");
  assert.equal(upcoming("2026-12-31", Date.parse("2026-12-31T20:00:00+09:00"), at), "2027-01-01");
});

test("해돋이 달 말", () => {
  assert.equal(seaText(Array(12).fill("바다"), true), "일 년 내내 바다에서 뜹니다.");
  assert.equal(seaText(Array(12).fill("산·섬"), true), "달마다 15일을 보면, 바다에서 뜨는 달이 없습니다.");
});

test("검색 결과는 국내의 산을 높은 순으로 먼저 보여 준다", () => {
  const row = (name: string, type: string, lat: string, ele?: string, where = "가, 나") => ({ name, type, lat, lon: "127", display_name: `${name}, ${where}, 대한민국`, extratags: ele ? { ele } : null });
  const got = found([row("남산", "station", "36"), row("남산", "peak", "36.1", "188.5", "부산"), row("남산", "peak", "36.2", "267", "서울"), row("남산", "peak", "36.2", "267", "서울"), row("남산", "peak", "35.0", undefined, "외국")].concat({ ...row("후지", "peak", "35.3", "3776"), lon: "138.7" }));
  assert.deepEqual(got.map((f) => [f.where, f.ele]), [["서울", 267], ["부산", 188.5], ["외국", undefined], ["가 나", undefined]]);
});

test("좌표를 적거나 주소에 담아 장소를 고른다", () => {
  assert.deepEqual(coords("37.6584, 126.9780"), { name: "37.6584, 126.9780", where: "", lat: 37.6584, lon: 126.978 });
  assert.equal(coords("북한산"), null);
  assert.equal(coords("35.68, 139.76"), null);
  const spot = { name: "북한산(백운대) & 친구", lat: 37.65874, lon: 126.97797, ele: 835.57 };
  const back = fromHash(`#rise&${toHash(spot)}`);
  assert.deepEqual(back, { name: "북한산(백운대) & 친구", where: "", lat: 37.65874, lon: 126.97797, ele: 836 });
  assert.equal(fromHash("#at=1,2,3,x"), null);
  assert.equal(fromHash("#rise"), null);
});

test("산꼭대기 높이를 알면 그 높이에서 본다", async () => {
  const height = async (lat: number, lon: number) => (lat === 37 && lon === 127 ? 700 : 750);
  const low = await horizon(37, 127, [90], height), top = await horizon(37, 127, [90], height, 836);
  assert.ok(top[0].deg < low[0].deg);
});
