import answersJson from "../data/answers.json";
import horizonJson from "../data/horizon.json";
import placesJson from "../data/places.json";
import { points, year } from "./view.ts";
import type { Answers, Place } from "./types.ts";

export const SITE = "https://leesean2.github.io/haegajyeo";
export const answers = answersJson as Answers;
// 화면은 모든 곳에 만들어 공유한 주소가 끊기지 않게 하고, 목록에는 AI가 노을을 말한 곳만 올린다.
export const all = placesJson as Place[];
export const places = all.filter((p) => answers.claims.some((c) => c.place === p.id));
export const profile = (id: string) => points((horizonJson as Record<string, number[][]>)[id]);
export const rows = (id: string) => (horizonJson as Record<string, number[][]>)[id];
export const claimsOf = (id: string) => answers.claims.filter((c) => c.place === id).sort((a, b) => b.w.localeCompare(a.w));
/** AI가 노을을 가장 많이 말한 순서 */
export const ranked = () => [...places].sort((a, b) => claimsOf(b.id).length - claimsOf(a.id).length);
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const placeUrl = (page: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(page)}`;
export const categoryUrl = (key: string) => `https://www.genrank.com/ko-kr/c/${key}`;
/** 자료를 받은 날부터 365일 */
export const daysOf = (p: Place) => year(answers.at, p.lat, p.lon, profile(p.id), p.rise);
export const shareImage = (name: string) => ({ images: [{ url: `${SITE}/og/${name}.png`, width: 1200, height: 630 }] });
