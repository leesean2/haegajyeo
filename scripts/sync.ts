// 새 주 측정이 나오면 다시 받는다: .github/workflows/sync.yml이 매주 화요일 10시(KST)에 실행한다.
// GenRank.com API v2에서 여행지 답을 받아, 노을을 말한 문장과 그 장소를 data/answers.json에 저장한다.
import { readFile, rename, writeFile } from "node:fs/promises";
import { calls, get, NotFound } from "../lib/genrank.ts";
import { about, quote, seasonal, SUNSET } from "../lib/claims.ts";
import type { Answers, Claim, Place } from "../lib/types.ts";

const QUESTIONS = ["travel-beaches-best-general", "travel-beaches-best-general-2", "beaches-families-ko", "travel-islands-best-general",
  "travel-attractions-best-general", "travel-attractions-best-general-3", "travel-attractions-best-general-4", "travel-best-general",
  "campsites-best-general-6", "travel-parks-best-general-2"];
const FILE = "data/answers.json";
const save = async (d: Answers) => { await writeFile(`${FILE}.tmp`, JSON.stringify(d)); await rename(`${FILE}.tmp`, FILE); };

// 받지 못하면 지난 자료는 두고 실패한 날만 적어 화면에서 알린다.
process.on("uncaughtException", async (e) => {
  console.error(e);
  try { await save({ ...JSON.parse(await readFile(FILE, "utf8")), failed: new Date().toISOString().slice(0, 10) }); }
  finally { process.exit(1); }
});

type Result = { question: { text: string; categories: string[] }; entities: { slug: string }[]; responses: { model_id: string; response_text: string | null }[] };

const places: Place[] = JSON.parse(await readFile("data/places.json", "utf8"));
const { runs } = await get<{ runs: { week_start: string; status: string }[] }>("/runs", { weeks: "8" });
const weeks = [...new Set(runs.filter((r) => r.status === "completed").map((r) => r.week_start))].sort().reverse().slice(0, 6);
type Model = { model_id: string; name: string };
const { models, retired } = await get<{ models: Model[]; retired?: Model[] }>("/models");
const names = Object.fromEntries([...models, ...(retired ?? [])].map((m) => [m.model_id, m.name]));

const { categories } = await get<{ categories: { key: string; name_ko: string }[] }>("/categories");

const questions: Answers["questions"] = {}, seen = new Set<string>();
const claims: Claim[] = [];
let total = 0, mentioned = 0, turning = 0;
for (const w of weeks) for (const q of QUESTIONS) {
  let r: Result;
  try { r = await get<Result>(`/questions/${q}/results`, { week: w }, true); }
  catch (e) { if (e instanceof NotFound) continue; throw e; } // 그 주에 재지 않은 질문
  questions[q] = { text: r.question.text, category: r.question.categories[0] };
  for (const e of r.entities) seen.add(e.slug);
  for (const x of r.responses) {
    if (!names[x.model_id] || !x.response_text) continue;
    total++;
    const lines = x.response_text.split("\n").filter((l) => SUNSET.test(l));
    if (!lines.length) continue;
    mentioned++;
    if (lines.some(seasonal)) turning++;
    // GenRank.com 페이지가 없는 곳은 링크를 달 수 없어 싣지 않는다
    for (const p of places.filter((p) => p.page)) {
      const line = lines.find((l) => about(l, p, places));
      if (line) claims.push({ place: p.id, q, w, m: names[x.model_id], line: quote(line) });
    }
  }
}
if (!claims.length) throw new Error("노을 문장이 없어 지난 자료를 그대로 둡니다.");

const used = new Set(Object.values(questions).map((q) => q.category));
// 장소 페이지 주소가 최근 응답에 없으면 GenRank.com에서 이름이 바뀐 것일 수 있어 알린다
for (const p of places) if (p.page && !seen.has(p.page)) console.warn(`${p.name}: 응답에 ${p.page} 페이지가 없습니다. data/places.json을 확인해 주세요.`);
await save({ at: new Date().toISOString().slice(0, 10), weeks, questions, categories: Object.fromEntries(categories.filter((c) => used.has(c.key)).map((c) => [c.key, c.name_ko])), total, mentioned, seasonal: turning, claims });
console.log(`답 ${total}편, 노을 ${mentioned}편(철마다 방향이 다르다는 답 ${turning}편), 장소 문장 ${claims.length}건 (호출 ${calls}건)`);
