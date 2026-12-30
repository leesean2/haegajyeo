import answersJson from "../data/answers.json";
import horizonJson from "../data/horizon.json";
import placesJson from "../data/places.json";
import { points, seaInWeek, year } from "./view.ts";
import type { Answers, Checked, Place } from "./types.ts";

export const SITE = "https://leesean2.github.io/haegajyeo";
export const answers = answersJson as Answers;
// 화면은 모든 곳에 만들어 공유한 주소가 끊기지 않게 하고, 목록에는 AI가 노을을 말한 곳만 올린다.
export const all = placesJson as Place[];
export const places = all.filter((p) => answers.claims.some((c) => c.place === p.id));
export const profile = (id: string) => points((horizonJson as Record<string, number[][]>)[id]);
export const rows = (id: string) => (horizonJson as Record<string, number[][]>)[id];
/** AI 문장마다, 말한 주에 그곳의 해가 바다로 졌는지 견준 것. 최근 주부터다. */
export const claims: Checked[] = answers.claims.map((c) => { const p = all.find((x) => x.id === c.place)!; return { ...c, sea: seaInWeek(c.w, p.lat, p.lon, profile(p.id)) }; }).sort((a, b) => b.w.localeCompare(a.w));
export const claimsOf = (id: string) => claims.filter((c) => c.place === id);
/** 노을을 말한 답이 나온 질문. 많이 나온 순서다. */
export const asked = Object.keys(answers.questions).map((slug) => ({ slug, ...answers.questions[slug], claims: claims.filter((c) => c.q === slug) })).filter((q) => q.claims.length).sort((a, b) => b.claims.length - a.claims.length);
/** 그 질문들의 카테고리. 문장이 많은 순서다. */
export const topics = Object.keys(answers.categories).map((key) => ({ key, name: answers.categories[key], questions: asked.filter((q) => q.category === key), claims: claims.filter((c) => answers.questions[c.q].category === key) })).filter((t) => t.claims.length).sort((a, b) => b.claims.length - a.claims.length);
/** AI가 노을을 가장 많이 말한 순서 */
export const ranked = () => [...places].sort((a, b) => claimsOf(b.id).length - claimsOf(a.id).length);
export const questionUrl = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const placeUrl = (page: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(page)}`;
export const categoryUrl = (key: string) => `https://www.genrank.com/ko-kr/c/${key}`;
/** 자료를 받은 날부터 365일 */
export const daysOf = (p: Place) => year(answers.at, p.lat, p.lon, profile(p.id), p.rise);
/** 첫 화면과 질문 화면의 목록 한 줄 */
export const item = (p: Place) => ({ id: p.id, name: p.name, days: daysOf(p), url: placeUrl(p.page!), page: `${SITE}/p/${p.id}/` });
export const shareImage = (name: string) => ({ images: [{ url: `${SITE}/og/${name}.png`, width: 1200, height: 630 }] });
