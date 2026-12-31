import { test } from "node:test";
import assert from "node:assert/strict";
import { ease, heading, hm, sunset, trueNorth, appear, vanish } from "../lib/sun.ts";
import { AZ, horizon, kind } from "../lib/terrain.ts";
import { readFileSync } from "node:fs";
import { addDays, at, clock, dayFrom, evening, finding, frame, headline, ics, inKorea, morning, newYearDay, nextRise, points, seaRuns, seaText, since, upcoming, year, seaInWeek, seaLabel, tally, fromWest, nextSea, plan, split, west, seaFrom } from "../lib/view.ts";
import { about, quote, seasonal, SUNSET } from "../lib/claims.ts";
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

const json = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));

test("365일을 건너뛰며 세도 하루씩 정확히 센 것과 같다", () => {
  const horizon = json("horizon"), spots: { id: string; lat: number; lon: number }[] = json("places");
  // 산이 높은 곳, 섬이 많은 곳, 산꼭대기처럼 지평선이 눈높이보다 낮은 곳
  for (const id of ["songdo", "seonyu", "seongsan"]) for (const rise of [false, true]) {
    const p = spots.find((x) => x.id === id)!, profile = points(horizon[id]);
    const days = year("2027-01-01", p.lat, p.lon, profile, rise);
    for (let i = 0; i < 365; i += 13) {
      const day = addDays("2027-01-01", i), e = (rise ? morning : evening)(day, p.lat, p.lon, profile);
      const slow = rise ? appear(day, p.lat, p.lon, (az) => at(profile, az).deg) : vanish(day, p.lat, p.lon, (az) => Math.max(at(profile, az).deg, 0));
      assert.equal(e.gone.getTime(), slow.getTime(), `${id} ${rise} ${i}`);
      assert.equal(e.set.getTime(), (rise ? appear(day, p.lat, p.lon, () => 0) : vanish(day, p.lat, p.lon, () => 0)).getTime());
      const min = (slow.getTime() - Date.parse(`${day}T00:00:00+09:00`)) / 60_000;
      assert.equal(days[i], e.kind === "바다" ? min : -min, `${id} ${rise} ${i}`);
    }
  }
});

test("다대포는 일 년 내내 땅 뒤로 진다", () => {
  const p = json("places").find((x: { id: string }) => x.id === "dadaepo");
  assert.equal(seaText(year("2026-12-30", p.lat, p.lon, points(json("horizon").dadaepo))), "앞으로 1년 동안 해가 바다로 지는 날이 없습니다.");
});

test("언제 바다로 지는지 한 문장으로", () => {
  const land = (n: number) => Array(n).fill(-1050), sea = (n: number) => Array(n).fill(1050);
  const say = (days: number[], rise = false) => headline(days, "2026-12-30", rise).join(" ");
  assert.equal(say([...land(51), ...sea(246), ...land(68)]), "2월 19일부터 해가 바다로 져요");
  assert.equal(say([...land(51), ...sea(2), ...land(312)]), "2월 19일 해가 바다로 져요"); // 이틀뿐이면 "부터"라고 하지 않는다
  assert.equal(say([...sea(3), ...land(362)]), "1월 1일까지 해가 바다로 져요");
  assert.equal(say([...sea(1), ...land(364)]), "12월 30일 해가 바다로 져요");
  assert.equal(say(land(365)), "일 년 내내 해가 땅 뒤로 져요");
  assert.equal(say(sea(365), true), "일 년 내내 해가 바다에서 떠요");
  assert.deepEqual(seaRuns([...land(3), ...sea(2), ...land(1), ...sea(1)]), [{ start: 3, end: 4 }, { start: 6, end: 6 }]);
  assert.deepEqual(seaRuns(land(2)), []);
  assert.equal(seaText([...sea(246), ...land(119)]), "앞으로 1년 중 246일은 해가 바다로 집니다.");
  assert.deepEqual([finding(0, 10), finding(2, 10)], ["일 년 내내 바다로 지는 곳은 한 곳도 없습니다.", "일 년 내내 바다로 지는 곳은 2곳뿐입니다."]);
});

test("며칠 전에 만든 365일도 오늘부터 보여 준다", () => {
  const days = Array.from({ length: 365 }, (_, i) => i + 1);
  assert.deepEqual([since(days, 7)[0], since(days, 7)[364], since(days, 0)[0], since(days, 372)[0]], [8, 7, 1, 8]);
});

test("주소에 담긴 날짜는 다음에 올 그날이고, 없는 날짜는 버린다", () => {
  assert.equal(dayFrom("0219", "2026-12-30"), "2027-02-19");
  assert.equal(dayFrom("1230", "2026-12-30"), "2026-12-30");
  assert.equal(dayFrom("0229", "2026-12-30"), null);
  assert.equal(dayFrom("0229", "2027-12-30"), "2028-02-29");
  assert.equal(dayFrom("0229", "2027-03-01"), null); // 띠의 끝(365일)보다 뒤
  for (const bad of ["0230", "1301", "219", "", "abcd", null]) assert.equal(dayFrom(bad, "2026-12-30"), null);
});

test("목록에 나오는 장소, 질문, 카테고리마다 GenRank.com 주소가 있다", () => {
  const { claims, questions, categories } = json("answers"), spots: { id: string; page?: string }[] = json("places");
  for (const c of claims) {
    assert.ok(spots.find((p) => p.id === c.place)?.page, c.place);
    assert.ok(questions[c.q].text && categories[questions[c.q].category], c.q);
  }
});

test("AI 문장에서 노을을 찾고 링크를 지운다", () => {
  assert.ok(SUNSET.test("해 질 무렵 풍경") && SUNSET.test("서해 낙조") && !SUNSET.test("일출 명소"));
  assert.ok(!SUNSET.test("마음이 편안해지는 곳") && !SUNSET.test("혼잡해질 수 있어요") && SUNSET.test("해질녘") && SUNSET.test("섬 너머로 해지는 모습"));
  assert.equal(quote("- **꽃지** 낙조 ([a.com](https://a.com/x))[3]"), "꽃지 낙조");
  assert.equal(quote("꽃지 낙조예요. [1, 6]"), "꽃지 낙조예요.");
  assert.equal(quote("협재해수욕장 , 만리포 [2] . 1.5km"), "협재해수욕장, 만리포. 1.5km");
});

test("철마다 해 지는 방향이 다르다고 알려 주는 문장만 센다", () => {
  assert.ok(seasonal("겨울에는 해가 남서쪽 섬 뒤로 지는 위치가 바뀝니다") && seasonal("노을은 계절에 따라 방향이 달라요"));
  assert.ok(!seasonal("겨울에는 산책이나 일몰 감상 위주로 가기 좋아요") && !seasonal("계절에 따라 혼잡도가 달라 해질녘이 좋아요") && !seasonal("수평선 너머 낙조"));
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

test("국내 위치만 받는다", () => {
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
  // 해돋이 07:40(460분). 12월에는 새해 첫 해까지 남은 날, 새해 첫 해가 뜬 뒤에는 다음 해돋이
  assert.equal(nextRise({ day: "2026-12-05", min: 900 }, 460), 27);
  assert.equal(nextRise({ day: "2026-12-31", min: 0 }, 460), 1);
  assert.equal(nextRise({ day: "2027-01-01", min: 400 }, 460), 0);
  assert.equal(nextRise({ day: "2027-01-01", min: 461 }, 460), 1);
  assert.equal(nextRise({ day: "2027-01-11", min: 300 }, 460), 0);
  assert.equal(nextRise({ day: "2027-01-11", min: 900 }, 460), 1);
  assert.equal(clock(459), "07:39");
  const at = (day: string) => new Date(`${day}T17:30:00+09:00`);
  assert.equal(upcoming("2026-12-31", Date.parse("2026-12-31T17:00:00+09:00"), at), "2026-12-31");
  assert.equal(upcoming("2026-12-31", Date.parse("2026-12-31T20:00:00+09:00"), at), "2027-01-01");
});

test("해돋이 명소는 일 년 내내 바다에서 뜬다", () => {
  const json = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
  for (const p of json("places").filter((p: { rise?: boolean }) => p.rise)) assert.ok(year("2026-12-31", p.lat, p.lon, points(json("horizon")[p.id]), true).every((d) => d > 0), p.name);
});

test("달력 일정은 30분 전에 시작하며 알린다", () => {
  const file = ics("만리포 해넘이", new Date("2027-02-19T09:13:00Z"), "https://a.b/");
  assert.ok(file.includes("DTSTART:20270219T084300Z") && file.includes("TRIGGER:PT0S"));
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

test("높은 산에서는 60km 밖의 땅도 바다로 세지 않는다", async () => {
  const far = async (_lat: number, lon: number) => (lon < 126 ? 50 : -20); // 서쪽으로 90km부터 땅
  assert.notEqual(kind((await horizon(36, 127, [270], far, 1900))[0]), "바다");
  assert.equal(kind((await horizon(36, 127, [270], far, 5))[0]), "바다");
  assert.equal(kind((await horizon(36, 127, [270], async () => -20, 1900))[0]), "바다");
});

test("지금 해와 지는 자리를 한 화면에 담는다", () => {
  const x = (f: ReturnType<typeof frame>, set: number, back = 0) => 400 / 2 + (((set - f.center + 540) % 360) - 180 - back) * (400 / f.span);
  // 겨울 정오, 해 지기 1시간 전, 여름 아침. 지는 자리는 늘 오른쪽 끝 70px 안쪽이다.
  for (const [sun, set] of [[180, 242], [232, 242], [90, 300], [350, 5]]) {
    const f = frame(sun, set, 400, 50);
    assert.ok(f.span >= 50 && f.span <= 180);
    assert.ok(x(f, set) <= 330.001 && x(f, set) >= 200, `${sun} ${x(f, set)}`);
    if (f.span < 180) assert.ok(x(f, set, f.gap) >= 69.999);
  }
});

test("AI가 노을을 말한 주에 해가 진 쪽을 센다", () => {
  assert.equal(tally([7, 0, 3]), "말한 3번 중 1번은, 그 주에 해가 땅 뒤로 지는 곳이었습니다.");
  assert.equal(tally([0, 0]), "말한 2번 모두, 그 주에는 해가 땅 뒤로 지는 곳이었습니다.");
  assert.equal(tally([7, 7]), "말한 2번 모두, 그 주에는 해가 바다로 지는 곳이었습니다.");
  assert.equal(tally([0]), "말한 주에는 해가 땅 뒤로 지는 곳이었습니다.");
  assert.deepEqual([7, 3, 0].map(seaLabel), ["바다로", "3일만 바다로", "땅 뒤로"]);
  const land = (from: number, to: number) => points(AZ.map((a) => (a >= from && a < to ? [2, 5, 200] : [0, 0, 0])));
  // 겨울에는 남서쪽(240도쯤)으로 지므로 그쪽 땅에만 가린다
  assert.equal(seaInWeek("2026-12-27", 36.5, 126.3, land(225, 260)), 0);
  assert.equal(seaInWeek("2026-06-21", 36.5, 126.3, land(225, 260)), 7);
});

test("오늘 갈 곳, 기다릴 곳, 안 되는 곳으로 나누고 다 지고 나면 내일을 본다", () => {
  const days = (f: (i: number) => number) => ({ days: Array.from({ length: 365 }, (_, i) => f(i)) });
  const now = days(() => 1040), soon = days((i) => (i < 4 ? -1040 : 1040)), later = days((i) => (i < 50 ? -1040 : 1040)), no = days(() => -1040);
  const a = split([no, later, now, soon], 0, 900);
  assert.deepEqual([a.late, a.sea.length, a.wait.map((p) => p.next), a.never.length], [0, 1, [4, 50], 1]);
  const b = split([no, later, now, soon], 3, 1041); // 사흘 뒤 해가 다 진 저녁
  assert.deepEqual([b.late, b.sea.length, b.wait.map((p) => p.next)], [1, 2, [46]]);
  assert.deepEqual([nextSea(now.days, 900), nextSea(now.days, 1041), nextSea(soon.days, 900), nextSea(no.days, 0)], [0, 1, 4, undefined]);
});

test("서쪽 지형만 보내도 해가 지는 때와 가리는 땅이 같다", () => {
  const all = JSON.parse(readFileSync(new URL("../data/horizon.json", import.meta.url), "utf8")), places = JSON.parse(readFileSync(new URL("../data/places.json", import.meta.url), "utf8"));
  for (const p of places) for (const day of ["2026-12-21", "2027-03-20", "2027-06-21"]) {
    const a = evening(day, p.lat, p.lon, points(all[p.id])), b = evening(day, p.lat, p.lon, fromWest(west(all[p.id])));
    assert.deepEqual([b.gone, b.point.km], [a.gone, a.point.km], `${p.id} ${day}`);
  }
});

test("달력 파일과 보낼 글에 고른 날이 담긴다", () => {
  const p = plan("만리포", "2027-02-19", "18:20", "https://x/p/mallipo/");
  assert.equal(p.text, "만리포, 2월 19일 18:20에 해가 바다로 져요. https://x/p/mallipo/#d=0219");
  assert.match(decodeURIComponent(p.file), /DTSTART:20270219T085000Z/);
});

test("받은 링크의 장소 이름이 달력 파일에 항목을 끼워 넣지 못한다", () => {
  const f = fromHash("#at=37.5,126.9,0," + encodeURIComponent("a\r\nURL:http://x.y;,"))!;
  const lines = ics(`${f.name} 해넘이`, new Date("2027-01-01T08:00:00Z"), "u").split("\r\n");
  assert.ok(!lines.some((l) => l.startsWith("URL:")));
  assert.ok(lines.includes("SUMMARY:a URL:http://x.y\\;\\, 해넘이"));
});

test("바다로 지는 날이 일주일이 안 이어지면 부터라고 하지 않는다", () => {
  assert.equal(seaFrom([-1, 1, 1, -1], 1, "내일"), "내일은 바다로 집니다.");
  assert.equal(seaFrom([-1, -1, 1, -1], 2, "3월 10일"), "3월 10일에는 바다로 집니다.");
  assert.equal(seaFrom([-1, ...Array(7).fill(1)], 1, "내일"), "내일부터는 바다로 집니다.");
});
