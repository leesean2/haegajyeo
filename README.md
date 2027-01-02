# 해가 저기서 뜨고 져요

AI가 노을 명소라고 한 곳 가운데 오늘 해가 정말 바다로 지는 곳은 어디인지, 아니라면 언제 가야 하는지 알려 주는 웹입니다. 첫 화면에서 해를 손가락으로 끌어내리면 그곳의 실제 지형에서 바다로 지는지, 땅 뒤로 지는지 바로 보입니다.

https://leesean2.github.io/haegajyeo/

![휴대폰 첫 화면 네 장. 꽃지에서 해를 끌어내리기 전, 바다로 진 때, 만리포에서 땅 뒤로 진 때, 가기로 한 날을 정하고 다시 열었을 때](docs/phone.png)

일몰을 보러 해변에 가려는 사람이 출발 전에, 또는 그 자리에서 엽니다. [PC 화면](docs/screen.png)도 따로 맞췄습니다.

## 눌러 볼 것

| 누르는 것 | 화면에 나오는 결과 | 코드 |
|---|---|---|
| 첫 화면의 해를 아래로 끌기 | 시각이 흐르고 하늘이 물들다가 "해가 바다로 졌어요" 또는 "땅 뒤로 졌어요"가 나옴. 가리는 땅까지의 거리와 바다로 지기 시작하는 날도 나옴. 4초 동안 손대지 않으면 저절로 한 번 짐 | `components/Fall.tsx` |
| "꽃지", "만리포" 같은 이름 | AI가 말한 다른 곳의 지형과 지금 해로 바뀜 | `components/Fall.tsx` |
| "오늘 갈래요", "2월 19일에 갈래요" | 다음에 열면 맨 위에 "만리포 가는 날, 50일 남음"이 나옴. 이어서 "달력에 담기"를 누르면 30분 전 알림이 든 달력 파일을 받음 | `components/Fall.tsx`, `lib/view.ts`의 `plan` |
| "친구에게 보내기" | 휴대폰의 보내기 창이 열림. 없는 브라우저에서는 글을 복사하고 "보낼 글을 복사했습니다"라고 알림 | `components/Actions.tsx` |
| 그 아래 세 칸 | 오늘 바다로 지는 곳과 시각, 기다리면 되는 곳과 날짜, 기다려도 땅 뒤로 지는 곳 | `components/Today.tsx` |
| 장소 이름 | "2월 19일부터 해가 바다로 져요" 한 문장과 1년 띠. 띠를 밀면 그날의 수평선으로 바뀜 | `app/p/[id]/page.tsx`, `components/Scene.tsx` |
| "휴대폰을 들고 몸 돌려 보기" | 나침반을 따라 수평선이 돌고, 해가 지는 쪽을 찾음. PC에서는 마우스로 끎 | `components/Scene.tsx` |
| "가려는 곳 찾기", "지금 내 위치에서 보기" | 국내 산, 바닷가 이름이나 좌표, 서 있는 곳의 수평선을 그 자리에서 계산. 고른 곳은 "내 장소"로 남아 다시 열 때 나옴 | `components/Viewer.tsx` |
| "해돋이", 첫 화면 아래의 해돋이 명소 | 해가 뜨는 시각과 자리. 12월에는 1월 1일 첫 해를, 그 밖에는 다음 해돋이를 보여 줌 | `components/Scene.tsx`, `components/Rise.tsx` |

![세 칸 목록, 만리포의 1년 띠, 몸을 돌려 보는 수평선](docs/phone-more.png)

`/q/질문`, `/c/카테고리` 화면은 그 질문이나 분류에서 AI가 말한 곳만 모아 오늘 갈 곳과 기다릴 곳을 나눕니다. 보낸 주소를 열면 같은 곳, 같은 날이 보입니다. 다시 올 때마다 오늘 갈 곳이 바뀌고, AI가 말한 곳은 매주 화요일 새 측정으로 바뀝니다.

## 쓴 GenRank.com API v2

- `GET /runs`: 측정이 끝난 주
- `GET /models`: AI 이름(지금은 빠진 AI의 지난 답까지 셉니다)
- `GET /questions/{slug}/results`: 질문별 AI 답 원문, 질문 이름, 카테고리, 장소 페이지 주소
- `GET /categories`: 카테고리 이름

`scripts/sync.ts`가 받아 노을을 말한 문장과 장소를 `data/answers.json`에 저장합니다. 매주 화요일 10시(KST)에 [GitHub Actions](.github/workflows/sync.yml)가 새 주를 받아 다시 배포합니다.

화면의 장소, 질문, 카테고리에는 각각 GenRank.com 페이지 링크가 있습니다.

### API 응답이 화면이 되는 길

아래는 [`scripts/sync.ts`](scripts/sync.ts), [`lib/data.ts`](lib/data.ts), [`components/Talk.tsx`](components/Talk.tsx)에서 몇 줄을 골라 줄인 것입니다.

```ts
// scripts/sync.ts: 응답에서 노을을 말한 줄과 장소를 골라 data/answers.json에 저장
r = await get<Result>(`/questions/${q}/results`, { week: w }, true);
const lines = x.response_text.split("\n").filter((l) => SUNSET.test(l));
if (line) claims.push({ place: p.id, q, w, m: names[x.model_id], line: quote(line) });
await save({ at, weeks, questions, categories, total, mentioned, seasonal: turning, claims });

// lib/data.ts: 저장한 문장마다 그 주에 바다로 진 날을 지형으로 계산
export const claims = answers.claims.map((c) => ({ ...c, sea: seaInWeek(c.w, p.lat, p.lon, profile(p.id)) }));
export const places = all.filter((p) => answers.claims.some((c) => c.place === p.id));   // 화면의 장소 목록

// components/Talk.tsx: AI 이름, 측정 주, 답 문장을 화면에 표시
<p><b>{c.m}</b> · {c.w} 주 측정</p>
<blockquote>{c.line}</blockquote>
```

새 주 측정은 예약 작업 [`.github/workflows/sync.yml`](.github/workflows/sync.yml)이 받습니다. 아래는 그 파일을 줄인 것입니다.

```yaml
on:
  schedule:
    - cron: "0 1 * * 2"        # 화요일 10:00 KST
steps:
  - run: npm run sync          # GenRank.com에서 새 주의 답을 받아 data/answers.json에 저장
    continue-on-error: true    # 받지 못한 날도 자료에 적어 화면에서 알린다
  - run: npm test              # 새 자료가 화면을 깨뜨리면 배포하지 않는다
  - run: npm run build
  - run: git add data && git commit -m "주간 측정 자료 갱신" && git push
```

## 실행

```
npm ci
copy .env.example .env   # GENRANK_API_KEY 입력
npm run sync             # AI 답 받기
npm run horizon          # 장소를 바꿨을 때만
npm test
npm run build            # out/
```

## 휴대폰 화면

바닷가에서 한 손으로 여는 화면이라 휴대폰을 기본으로 정하고, 900px부터 넓은 배치로 바꿉니다.

- 순서: 질문과 한 줄 소개, 끌어내릴 해, 결과와 바로 할 일 두 가지가 한 화면에 들어옵니다. 그 아래로 오늘 갈 곳, 기다릴 곳, 못 가는 곳, 자료에서 찾은 사실이 이어집니다. AI에게 물은 질문과 분류 목록은 접어 두었습니다.
- 색: 첫 화면은 해가 내려가는 만큼 낮의 살구색(`#ffe3ad`)에서 저녁의 와인색(`#3b1723`)으로 바뀌고, 글자도 진한 색에서 밝은 색으로 바뀝니다. 오늘 갈 곳은 해 질 때의 주황(`#ee8a52`에서 `#ffb95f`), 기다릴 곳은 와인색(`#5e2430`), 못 가는 곳은 해가 진 뒤의 어두운 색(`#14181c`)입니다. 색만 봐도 셋이 갈립니다. 장소 화면의 저녁 하늘은 첫 화면과 같은 색(`lib/view.ts`의 `DUSK`)이고, 해돋이는 갈색(`#2b1d1c`)에서 살구색(`#ffd9a0`)으로 밝아집니다. 하늘에 파란색과 보라색은 쓰지 않습니다.
- 글꼴: Pretendard 하나를 굵기로 나눕니다. 첫 화면 제목 36px 900, 목록 제목 34px 900, 장소 22px 800, 시각 17px에 숫자 폭을 맞췄습니다.
- 손짓: 해를 감싼 120px 원만 손가락을 잡고, 나머지 풍경은 평소처럼 화면을 넘깁니다. 움직임을 줄인 기기에서는 저절로 지지 않고, 누르면 결과가 바로 나옵니다.
- 삼성 인터넷의 어두운 화면은 CSS 색을 뒤집습니다. 배경을 SVG로 칠해 주황과 와인색이 그대로 남게 했습니다.

스타일은 첫 HTML의 `<style>`에 넣어(`app/layout.tsx`), 통신이 느린 바닷가에서도 스타일 파일을 기다리지 않습니다. 아래는 [`app/home.ts`](app/home.ts)에서 몇 줄을 골라 줄인 것입니다.

```css
.fall { position: relative; height: clamp(600px, calc(100svh - 40px), 820px); margin: 0 -24px; color: #2a1420; }  /* 아래 목록이 40px 보이게 */
.fall.dusk, body:has(.fall.dusk) header { color: #fff3dc; }                                                    /* 해가 지면 밝은 글자 */
.fall .sun { position: absolute; width: 120px; height: 120px; border-radius: 50%; touch-action: none; cursor: grab; }
.fall h1 { margin: 0 0 8px; font-size: 36px; font-weight: 900; line-height: 1.22; letter-spacing: -.01em; }
.names button { flex: none; min-height: 44px; border-bottom: 3px solid transparent; font-size: 17px; font-weight: 700; }
.today h1, .today h2 { margin: 4px 0 14px; font-size: 34px; font-weight: 900; line-height: 1.25; letter-spacing: -.01em; }
.act a, .act button { flex: 1; min-height: 48px; border: 2px solid currentColor; border-radius: 26px; font-size: 15px; font-weight: 800; }
@media (min-width: 900px) {
  .fall { height: clamp(600px, 88svh, 820px); margin: 0; }
  .fall h1 { font-size: 54px; }
  .today { display: grid; grid-template-columns: calc(var(--side) + 350px) 1fr calc(var(--side) + 330px); }
}
```

크기 여섯 가지에서 첫 화면, 만리포, 질문 화면을 열어 잰 값입니다. 2026년 12월 31일 PC의 Chromium으로 쟀습니다. 같은 날 Galaxy S24+의 Chrome과 삼성 인터넷에서 해 끌기, 저절로 지기, 가는 날 저장과 다시 열기가 되는지 확인했습니다.

| 화면 | 가로 넘침 | 첫 화면 제목 아래 끝 | 끌어내릴 해의 가운데 | "갈래요" 버튼 아래 끝 | 장소 화면의 1년 띠 아래 끝 | 가장 낮은 버튼 | 가장 작은 글자 | 입력 글자 |
|---|---|---|---|---|---|---|---|---|
| 320×568 | 0px | 179px | 274px | 454px | 314px | 38px | 13px | 16px |
| 360×640 | 0px | 179px | 274px | 454px | 314px | 38px | 13px | 16px |
| 390×844 | 0px | 179px | 306px | 658px | 314px | 38px | 13px | 16px |
| 412×915 | 0px | 179px | 312px | 674px | 314px | 38px | 13px | 16px |
| 768×1024 | 0px | 179px | 312px | 674px | 314px | 38px | 13px | 16px |
| 1440×900 | 0px | 243px | 341px | 666px | 419px | 42px | 13px | 16px |

가장 좁은 320px에서도 질문, 해, 결과, 버튼 두 개가 스크롤 없이 보입니다. 키가 작은 휴대폰에서는 버튼이 수평선을 덮지 않게 수평선을 올립니다. 입력 글자가 16px이라 iPhone에서 화면이 확대되지 않습니다.

## 늦거나 비었거나 실패했을 때

![첫 화면의 장소 찾기. 찾는 이름이 없을 때, 검색 답이 늦을 때, 높이 자료를 받지 못했을 때](docs/states.png)

| 언제 | 화면에 나오는 말 | 코드 |
|---|---|---|
| 찾는 이름이 없음 | 찾지 못했습니다. 봉우리 이름이나 "37.65, 126.97" 같은 좌표로 적어 보세요. | `components/Viewer.tsx` |
| 장소 검색이 6초 넘게 걸림 | 검색 답이 늦게 오고 있습니다. 조금만 기다려 주세요. | `components/Viewer.tsx` |
| 장소 검색 실패 | 장소 검색이 되지 않습니다. 잠시 뒤 다시 눌러 주세요. | `components/Viewer.tsx` |
| 높이 자료가 6초 넘게 걸림 | 높이 자료가 늦게 오고 있습니다. 조금만 기다려 주세요. | `components/Viewer.tsx` |
| 높이 자료를 받지 못함 | 높이 자료를 받지 못했습니다. 연결을 확인하고 다시 눌러 주세요. | `components/Viewer.tsx` |
| 나침반을 쓸 수 없음 | 이 기기에서는 나침반을 읽지 못했습니다. 그림을 옆으로 밀어 보세요. | `components/Scene.tsx` |
| 위치 권한이 없음 | 위치를 받지 못했습니다. 위치 권한을 확인해 주세요. | `components/Viewer.tsx` |
| GenRank.com에서 이번 주 답을 받지 못함 | (날짜)에 AI 답을 새로 받지 못해 지난 자료를 보여 줍니다. | `scripts/sync.ts`, `app/layout.tsx` |
| 오늘 바다로 지는 곳이 없음 | 오늘은 한 곳도 없습니다. | `components/Today.tsx` |
| 이 장소를 말한 답이 없음 | 받아 둔 주에는 이곳의 노을을 말한 답이 없습니다. | `app/p/[id]/page.tsx` |

[`components/Viewer.tsx`](components/Viewer.tsx)의 장소 찾기에서 핵심만 줄여 옮긴 것입니다. 말은 [`lib/notices.ts`](lib/notices.ts)에 있고, 화면에서는 `<p role="status">`에 나와 화면 낭독기도 읽습니다.

```tsx
setResults([]); setFindNote(SEARCHING);                                                   // 장소를 찾는 중입니다.
const slow = setTimeout(() => mine === asked.current && setFindNote(SEARCH_SLOW), 6000);  // 6초: 늦게 오고 있습니다
try {
  const res = await fetch(searchUrl(text), { signal: AbortSignal.timeout(15_000) });      // 15초: 그만 기다림
  if (!res.ok) throw new Error(String(res.status));
  setFindNote(list.length ? "" : SEARCH_EMPTY);                                           // 찾지 못했습니다
} catch {
  if (mine === asked.current) setFindNote(SEARCH_FAILED);                                 // 검색이 되지 않습니다
} finally { clearTimeout(slow); }
```

위의 말이 화면에 나오는 자리입니다.

```tsx
<p className="meta status" role="status">{findNote}</p>   // components/Viewer.tsx: 장소 검색, 높이 자료, 위치
<p className="status" role="status">{skyNote}</p>         // components/Scene.tsx: 나침반
{answers.failed && <p className="warn">{answers.failed}에 AI 답을 새로 받지 못해 지난 자료를 보여 줍니다.</p>}   // app/layout.tsx
{sea.length ? <ul>…</ul> : <p>{late ? "내일" : "오늘"}은 한 곳도 없습니다.</p>}   // components/Today.tsx
{!claims.length && <p className="meta">받아 둔 주에는 이곳의 노을을 말한 답이 없습니다.</p>}   // app/p/[id]/page.tsx
```

## 자료에서 찾은 것

AI가 노을 명소로 말한 곳 중 10곳(`data/places.json`)을 골라 세었습니다. 말한 곳을 모두 담지는 못했습니다. 같은 기간에 운여해변(7편), 제부도(3편) 같은 곳도 노을과 함께 나왔지만 아래 숫자에는 없습니다.

**AI가 노을 명소로 말한 49번 중 20번은, 그 주에 해가 땅 뒤로 지는 곳이었습니다.** 만리포는 8번 모두 그랬고, 꽃지는 15번 모두 바다로 지는 주였습니다.

AI 답마다 GenRank.com의 측정 주가 있어, 그 주 7일의 해넘이를 그 장소의 지형으로 다시 계산해 견주었습니다(`lib/data.ts`의 `claims`). 하루라도 바다로 지면 땅 뒤로 세지 않습니다. 첫 화면에는 이번 주에 AI가 말한 곳과 결과가 나오고, 매주 자료와 함께 바뀝니다.

**그 10곳 가운데 일 년 내내 해가 바다로 지는 곳은 한 곳도 없습니다.**

여행지, 해변 질문의 AI 답 399편 중 152편이 노을을 말했습니다(2026-11-22 ~ 2026-12-27 주). 그런데 해 지는 방향이 철마다 달라진다고 알려 준 답은 한 편도 없습니다. 실제로는 여름과 겨울에 60도쯤 달라, 같은 해변도 어떤 철에는 섬이나 산 뒤로 집니다. 10곳을 365일씩 계산하면(2026-12-31부터) 이렇습니다.

| 곳 | 바다로 지는 날 | 곳 | 바다로 지는 날 |
|---|---|---|---|
| 꽃지해수욕장 | 336일 | 대천해수욕장 | 203일 |
| 을왕리해수욕장 | 304일 | 이호테우해변 | 178일 |
| 만리포해수욕장 | 246일 | 석모도 민머루해변 | 71일 |
| 변산해수욕장 | 227일 | 선유도해수욕장 | 63일 |
| 격포해수욕장 | 214일 | 다대포해수욕장 | 0일 |

AI 문장과 지형 계산을 견주어야만 보이는 사실이라, 첫 화면의 순서와 문장을 모두 이 계산에서 만듭니다. 자료가 바뀌면 문장도 바뀝니다.

## 계산

- 해의 위치: `lib/sun.ts` (NOAA 근사식)
- 지평선: `lib/terrain.ts`. 사방 360도를 1도씩, 60km까지(높은 산에서는 바다 수평선이 보이는 거리까지) 높이를 읽고 지구 곡률과 대기 굴절을 뺍니다. 높이는 [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)(Mapzen, AWS).
- 장소 좌표: © OpenStreetMap 기여자
- 한계: 작은 바위, 건물, 나무, 구름은 반영되지 않습니다.
