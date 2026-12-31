// 화면 스타일(CSS). app/layout.tsx가 첫 HTML의 <style>에 넣는다.
export default `
/* 첫 화면 맨 위: 해를 끌어내리는 풍경. 휴대폰 한 화면을 채우되, 아래 목록이 조금 보이게 40px를 남긴다. 낮에는 진한 글자, 해가 지면(.dusk) 밝은 글자다. */
.fall { position: relative; height: clamp(600px, calc(100svh - 40px), 820px); margin: 0 -24px; overflow: hidden; color: #2a1420; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23f0a860'/%3E%3Cstop offset='0.65' stop-color='%23ffe3ad'/%3E%3Cstop offset='0.66' stop-color='%23c08a62'/%3E%3Cstop offset='1' stop-color='%235a3a34'/%3E%3C/linearGradient%3E%3Crect width='1' height='1' fill='url(%23g)'/%3E%3C/svg%3E") 0 0 / 100% 100%; }
.fall.dusk, body:has(.fall.dusk) header { color: #fff3dc; }
body:has(.fall.dusk) header a { filter: none; }
.fall:not(.dusk) .top > :not(.going) { filter: brightness(0); }
.fall canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.fall .sun { position: absolute; left: 0; top: 0; width: 120px; height: 120px; padding: 0; border: 0; border-radius: 50%; background: none; touch-action: none; cursor: grab; }
.fall .sun[hidden] { display: none; }
.fall .top, .fall .low { position: absolute; left: 0; right: 0; padding: 0 24px; pointer-events: none; }
.fall :is(a, button) { pointer-events: auto; }
.fall .top { top: 52px; }
.fall .top p { margin: 0; font-size: 16px; font-weight: 600; }
.fall .top p a { display: inline-block; padding: 8px 0; font-size: 15px; font-weight: 700; }
.fall h1 { margin: 0 0 8px; font-size: 36px; font-weight: 900; line-height: 1.22; letter-spacing: -.01em; }
.fall .going { display: flex; align-items: center; margin: 0 0 6px; padding-left: 16px; border-radius: 24px; background: #5e2430; color: #fff3dc; }
.fall .top .going a { flex: 1; display: flex; gap: 6px; padding: 11px 0; text-decoration: none; }
.fall .going a span { margin-left: auto; font-weight: 900; }
.going .drop { color: inherit; min-width: 44px; }
.fall .low { bottom: 10px; color: #fff3dc; }
.fall .act { margin: 0; }
.fall .later { visibility: hidden; }
.fall [role="status"] { min-height: 22px; margin: 6px 0 0; font-size: 14px; font-weight: 600; }
.names { display: flex; gap: 20px; margin: 0 -24px; padding: 0 24px; overflow-x: auto; scrollbar-width: none; pointer-events: auto; }
.names button { flex: none; min-height: 44px; padding: 0; border: 0; border-bottom: 3px solid transparent; background: none; font-size: 17px; font-weight: 700; opacity: .75; }
.names button[aria-pressed="true"] { border-color: #ffb95f; font-weight: 900; opacity: 1; }
.fall .source { margin: 4px 0 0; font-size: 13px; }
/* 그 아래 세 칸. 휴대폰이 기본이라 세 칸을 위에서 아래로 놓고, 900px부터 옆으로 나란히 놓는다. 글자 34px 제목, 22px 장소, 누르는 곳은 34px 이상이다. */
.today { margin: 0 -24px; }
.today > div { padding: 34px 24px 30px; }
/* 삼성 인터넷의 어두운 화면은 CSS 배경색을 어둡게, 진한 글자를 밝게 뒤집는다. 배경은 SVG 그림으로 칠하고, 주황 위의 글자는 filter로 검게 잡는다. */
.today .sea { padding-top: 64px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ee8a52'/%3E%3Cstop offset='1' stop-color='%23ffb95f'/%3E%3C/linearGradient%3E%3Crect width='1' height='1' fill='url(%23g)'/%3E%3C/svg%3E") 0 0 / 100% 100%; color: #2a1420; }
.today .sea > *, body:has(.today) header a { filter: brightness(0); }
.today .wait { background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3Crect width='1' height='1' fill='%235e2430'/%3E%3C/svg%3E") 0 0 / 100% 100%; }
.today .end { padding-top: 14px; }
.fall + .today .sea { padding-top: 34px; }
.today .sea > p { margin: 0; font-size: 15px; font-weight: 700; }
.today h1, .today h2 { margin: 4px 0 14px; font-size: 34px; font-weight: 900; line-height: 1.25; letter-spacing: -.01em; }
.today li a { display: flex; justify-content: space-between; align-items: baseline; padding: 9px 0; font-size: 22px; text-decoration: none; }
.today li { display: flex; align-items: baseline; gap: 14px; }
.today li a:first-child { flex: 1; }
.today li a.gr { flex: none; padding: 9px 0; font-size: 13px; font-weight: 500; text-decoration: underline; opacity: .85; }
.today li b { font-weight: 800; }
.today li span { font-size: 17px; font-variant-numeric: tabular-nums; }
.today li span::after { content: "›"; margin-left: 10px; opacity: .6; }
.today .source { margin: 14px 0 0; font-size: 14px; font-weight: 500; }
.source a { display: inline-block; padding: 10px 0; }
.heard li { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; padding: 6px 0 10px; border-bottom: 1px solid var(--line); }
.today .heard a { display: inline-block; padding: 8px 0; font-size: inherit; text-decoration: underline; }
.heard > li > a { font-size: 18px; font-weight: 800; }
.today .heard span { flex-basis: 100%; font-size: 14px; color: var(--sub); }
.today .heard span a { padding: 9px 0; }
.today .heard span::after { content: none; }
.heard b, .real b { color: #ffdf9e; }
.heard .land b, .land.real b { color: inherit; }
/* 첫 화면에서 바로 하는 두 가지: 달력에 담기, 보내기 */
.act { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 16px 0 4px; }
.act p { flex-basis: 100%; margin: 0; font-size: 14px; font-weight: 700; }
.act p:empty { display: none; }
.act a, .act button { flex: 1; display: flex; justify-content: center; align-items: center; min-height: 48px; padding: 0 12px; border: 2px solid currentColor; border-radius: 26px; background: none; color: inherit; font: inherit; font-size: 15px; font-weight: 800; text-decoration: none; white-space: nowrap; cursor: pointer; }
summary { min-height: 44px; margin-top: 26px; font-size: 18px; font-weight: 800; cursor: pointer; }
summary h2 { display: inline; }
section > details > summary { margin-top: 0; }
/* 갱신 실패 안내가 있으면 머리글을 안내 위에 따로 둔다. 겹치면 둘 다 읽을 수 없다. */
body:has(.warn) header { position: static; color: var(--ink); }
body:has(.warn) header a { filter: none; }
/* 넓은 화면: 세 칸을 나란히 */
@media (min-width: 900px) {
  .fall { height: clamp(600px, 88svh, 820px); margin: 0; }
  .fall .top, .fall .low { padding: 0 var(--side); }
  .fall .top { top: 72px; }
  .fall .top p { font-size: 18px; }
  .fall h1 { font-size: 54px; }
  .fall .act { max-width: 440px; }
  .fall .going { max-width: 440px; }
  .names { margin: 0; padding: 0; gap: 28px; }
  .today { margin: 0; }
  .today { display: grid; grid-template-columns: calc(var(--side) + 350px) 1fr calc(var(--side) + 330px); }
  .today > div { padding: 100px 44px 40px; }
  .today .sea { padding-top: 76px; padding-left: var(--side); }
  .fall + .today > div { padding-top: 58px; }
  .fall + .today .sea { padding-top: 34px; }
  .fall + .today .end { padding-top: 28px; }
  .today .never { padding-right: var(--side); }
  .today .end { grid-column: 1 / -1; padding: 28px var(--side) 30px; }
  .today h1, .today h2 { font-size: 38px; }
  .finding { font-size: 24px; }
  .heard { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; }
}
`;
