import { test } from "node:test";
import assert from "node:assert/strict";
import { heading, hm, sunset, vanish } from "../lib/sun.ts";
import { horizon, kind } from "../lib/terrain.ts";
import { seaText } from "../lib/view.ts";
import { quote, SEASON, SUNSET } from "../lib/claims.ts";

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

test("AI 문장에서 노을과 계절을 찾고 링크를 지운다", () => {
  assert.ok(SUNSET.test("해 질 무렵 풍경") && SUNSET.test("서해 낙조") && !SUNSET.test("일출 명소"));
  assert.ok(SEASON.test("겨울에는 섬 뒤로") && !SEASON.test("노을이 예뻐요"));
  assert.equal(quote("- **꽃지** 낙조 ([a.com](https://a.com/x))[3]"), "꽃지 낙조");
});
