// 화면 스타일(CSS). app/layout.tsx가 첫 HTML의 <style>에 넣는다.
export default `
html { scroll-behavior: smooth; }
:root { color-scheme: dark; --bg: #14181c; --ink: #f3ead8; --sub: #b0a693; --line: #333a40; --sun: #f0914a; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 "Pretendard Variable", Pretendard, system-ui, sans-serif; word-break: keep-all; overflow-wrap: anywhere; }
header, main, footer, .warn { max-width: 480px; margin: 0 auto; padding-left: 24px; padding-right: 24px; }
header { position: absolute; z-index: 2; left: 0; right: 0; padding-top: 8px; font-size: 14px; font-weight: 800; color: #fff; }
main > :first-child:not(.viewer, .today, .fall) { padding-top: 56px; }
body:has(.today) header { color: #2a1420; }
header a { display: inline-block; padding: 10px 0; text-decoration: none; }
a { color: inherit; text-underline-offset: 3px; }
h1 { font-size: 26px; line-height: 1.3; margin: 10px 0 20px; text-wrap: balance; }
h2 { font-size: 18px; margin: 0 0 4px; }
section { margin-top: 40px; }
.viewer, .today, .fall { margin-top: 0; }
h3 { margin: 26px 0 0; font-size: 18px; }
.week { white-space: nowrap; }
.finding { text-wrap: balance; margin: 0; font-size: 19px; font-weight: 800; color: #ffdf9e; }
.finding ~ .meta { min-height: 0; }
.links a { display: inline-block; padding: 10px 0; margin-right: 14px; }
/* 한 장소: 언제 바다로 지는지와 1년 띠 */
.scene { position: relative; }
.viewer { margin-left: -24px; margin-right: -24px; }
.viewer > .scene > :not(.stage, .turn) { padding-left: 24px; padding-right: 24px; }
.year { padding-top: 76px; padding-bottom: 28px; }
.year h1, .year h2 { margin: 0 0 24px; font-size: 40px; font-weight: 900; line-height: 1.22; letter-spacing: -.01em; }
.year small { display: block; margin-bottom: 4px; font-size: 17px; font-weight: 700; letter-spacing: 0; }
.year b { color: #ffdf9e; }
.strip { position: relative; height: 92px; background: #2a2526; }
/* 손잡이 한가운데가 띠의 양 끝까지 가도록 손잡이 폭의 절반씩 넓힌다 */
.strip > * { position: absolute; left: -15px; top: -8px; width: calc(100% + 30px); height: calc(100% + 16px); margin: 0; }
.strip input { background: none; appearance: none; cursor: ew-resize; }
.strip input::-webkit-slider-runnable-track { height: 100%; }
.strip input::-webkit-slider-thumb { appearance: none; width: 30px; height: 100%; }
.strip input::-moz-range-thumb { width: 30px; border: 0; background: none; }
.ticks { position: relative; height: 24px; margin: 10px 0 20px; font-size: 15px; font-weight: 600; }
.ticks span { position: absolute; white-space: nowrap; }
.year .primary { min-height: 54px; }
.stage { position: relative; height: clamp(480px, 88svh, 700px); background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%233b1723'/%3E%3Cstop offset='0.65' stop-color='%23d65f4f'/%3E%3Cstop offset='1' stop-color='%2314181c'/%3E%3C/linearGradient%3E%3Crect width='1' height='1' fill='url(%23g)'/%3E%3C/svg%3E") 0 0 / 100% 100%; color: #fff; }
.turn { position: absolute; top: 10px; right: 16px; z-index: 3; display: flex; padding: 3px; border-radius: 24px; background: #2a2526; }
.turn button { min-height: 38px; padding: 0 12px; border: 0; border-radius: 20px; background: none; font-size: 13px; font-weight: 700; }
.turn button[aria-pressed="true"] { background: #fff; color: #222; font-weight: 800; }
.finder { margin-top: 40px; }
.finder h2 { margin-bottom: 12px; }
.panel { padding-top: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 0 18px; margin: 4px 0 18px; font-size: 17px; }
.chips a { padding: 10px 0 7px; color: var(--sub); text-decoration: none; border-bottom: 3px solid transparent; }
.chips a[aria-current] { color: #fff; font-weight: 800; border-color: #ffb45e; }
.words, .dock { position: absolute; left: 24px; right: 24px; pointer-events: none; text-shadow: 0 1px 8px rgba(0,0,0,.35); }
.words { top: 28px; }
.words button, .dock button { pointer-events: auto; }
.why { margin: 10px 0 0; font-size: 14px; }
.dock { bottom: 16px; text-align: center; }
.dock .status { margin: 0 0 8px; font-size: 14px; }
.dock .primary { min-height: 54px; text-shadow: none; }
.dock .primary[aria-pressed="true"] { background: rgba(0,0,0,.45); color: #fff; }
.find { display: flex; gap: 8px; margin-bottom: 12px; }
.find input { flex: 1; min-width: 0; min-height: 48px; padding: 0 18px; border-radius: 26px; border: 1px solid var(--line); background: transparent; color: var(--ink); font: inherit; }
.find button { width: auto; min-height: 44px; padding: 0 16px; }
.meta.status { min-height: 0; }
.status:empty { margin: 0; }
.found button { display: block; width: 100%; min-height: 48px; padding: 8px 0; text-align: left; background: none; border: 0; border-bottom: 1px solid var(--line); }
.found span { font-size: 14px; color: var(--sub); }
.saved .text { margin: 0 0 0 10px; }
.drop { min-width: 36px; min-height: 44px; border: 0; background: none; color: var(--sub); }
.name { margin: 0; font-variant-numeric: tabular-nums; }
.big { margin: 6px 0 0; font-size: 32px; font-weight: 900; line-height: 1.2; text-wrap: balance; }
.big b { color: #ffdf9e; } /* 삼성 인터넷 어두운 화면은 더 진한 노랑을 갈색으로 바꾼다 */
.sky { display: block; width: 100%; height: 100%; touch-action: pan-y; cursor: ew-resize; }
.meta, footer { font-size: 14px; color: var(--sub); }
.meta { margin: 8px 0; min-height: 44px; }
button { font: inherit; color: inherit; cursor: pointer; }
.primary, .secondary { width: 100%; min-height: 52px; border-radius: 27px; border: 2px solid transparent; font-weight: 800; }
/* 주요 버튼. 삼성 인터넷이 어두운 화면에서 색을 바꾸지 않게, 노을색은 그림으로 깔고 글자는 filter로 검게 한다. */
.primary, .fall .act > :first-child { border-color: transparent; color: #2a1420; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='600' viewBox='0 0 1 1' preserveAspectRatio='none'%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ffcf8a'/%3E%3Cstop offset='1' stop-color='%23ffb95f'/%3E%3C/linearGradient%3E%3Crect width='1' height='1' fill='url(%23g)'/%3E%3C/svg%3E") 0 0 / 100% 100% border-box; }
.primary:not([aria-pressed="true"]) > span, .fall .act > :first-child > span { display: inline-block; filter: brightness(0); }
.secondary { background: transparent; color: var(--ink); border-color: currentColor; }
.primary[aria-pressed="true"] { background: transparent; color: var(--ink); }
.actions { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; }
.text { border: 0; background: none; padding: 0; min-height: 44px; margin-right: 16px; text-decoration: underline; }
ul { list-style: none; padding: 0; margin: 0; }
.rows li { display: flex; align-items: center; gap: 14px; padding: 6px 0 12px; border-bottom: 1px solid var(--line); }
.rows svg { flex: none; border-radius: 8px; margin-top: 6px; }
.rows a { display: block; padding: 10px 0 2px; font-weight: 700; }
.rows span { font-size: 14px; color: var(--sub); }
.rows .links { margin: 0; font-size: 14px; }
.rows .links a { display: inline-block; padding: 8px 0; font-weight: 500; }
.talk li { padding: 14px 0; border-bottom: 1px solid var(--line); }
.talk p { margin: 0; font-size: 14px; }
.talk a { display: inline-block; padding: 10px 0; font-size: 14px; }
blockquote { margin: 6px 0 0; border: 0; padding: 0; }
.crumb { margin: 8px 0 0; font-size: 14px; }
.crumb a { display: inline-block; padding: 10px 0; }
.warn { font-size: 14px; color: var(--sun); }
footer { margin-top: 48px; padding-bottom: 32px; }
:focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; }
.mouse { display: none; margin: 0; font-size: 15px; }
/* 마우스를 쓰는 넓은 화면 */
@media (min-width: 900px) and (hover: hover) and (pointer: fine) {
  .dock .primary { display: none; }
  .mouse { display: block; }
  .swipe { display: none; }
}
/* 넓은 화면: 풍경은 창 전체, 글과 목록은 가운데 1080px */
@media (min-width: 900px) {
  header, main, footer, .warn { max-width: none; padding-left: var(--side); padding-right: var(--side); }
  body { --side: max(32px, calc((100vw - 1080px) / 2)); }
  header { padding-top: 16px; font-size: 18px; }
  main { padding: 0; }
  main > :not(.viewer, .today, .fall) { margin-left: var(--side); margin-right: var(--side); }
  .viewer, .today { margin: 0; }
  .viewer > .scene > :not(.stage, .turn) { padding-left: var(--side); padding-right: var(--side); }
  .year { padding-top: 96px; padding-bottom: 40px; }
  .year h1, .year h2 { font-size: 58px; }
  .year small { font-size: 19px; }
  .strip { height: 130px; }
  .year .primary { width: 340px; }
  .stage { height: clamp(560px, 100svh, 900px); }
  .turn { top: 18px; right: var(--side); }
  .turn button { font-size: 15px; padding: 0 20px; min-height: 42px; }
  .words, .dock { left: var(--side); right: auto; max-width: 800px; }
  .words { top: 56px; }
  .name { font-size: 19px; }
  .big { font-size: 48px; }
  .why { font-size: 16px; }
  .dock { bottom: 28px; text-align: left; }
  .dock .primary { width: 320px; }
  .panel { display: grid; grid-template-columns: 1fr 1fr; gap: 0 48px; align-items: start; padding-top: 28px; }
  .panel .finder { margin-top: 8px; }
  main > .finder { max-width: 620px; }
  .rows, .talk { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; }
}
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;
