// 해의 위치(NOAA 근사식)와 휴대폰이 보는 방향. 방위는 북 0, 시계 방향.
const rad = Math.PI / 180;

export function position(t: Date, lat: number, lon: number) {
  const n = t.getTime() / 864e5 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * n) * rad;
  const L = (280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 4e-7 * n) * rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const H = (280.46061837 + 360.98564736629 * n + lon) * rad - ra;
  const p = lat * rad;
  const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(dec) * Math.cos(p));
  return { alt: alt / rad, az: (az / rad + 540) % 360 };
}

// 해의 높이는 10분에 2.5도까지 바뀐다. 가장 높은(낮은) 지형과 그보다 멀면 10분씩 건너뛴다. 365일을 셀 때 스무 배쯤 빠르다.
const TEN = 600_000, FAR = 2.6;

/** 그날(KST) 정오 뒤로 처음 가려지는 때. skyline(방위)는 그 방위의 지평선 높이(도), top은 그중 가장 높은 값이다. */
export function vanish(day: string, lat: number, lon: number, skyline: (az: number) => number, top = 90) {
  let t = Date.parse(`${day}T12:00:00+09:00`);
  while (position(new Date(t), lat, lon).alt + 0.833 - FAR > top) t += TEN;
  const hidden = (ms: number) => { const p = position(new Date(ms), lat, lon); return p.alt + 0.833 <= skyline(p.az); };
  while (!hidden(t + 60_000) && t < Date.parse(`${day}T23:00:00+09:00`)) t += 60_000;
  return new Date(t + 60_000);
}

/** 그날(KST) 새벽 3시 뒤로 해가 처음 지평선 위에 보이는 때. low는 가장 낮은 지형이다. */
export function appear(day: string, lat: number, lon: number, skyline: (az: number) => number, low = -90) {
  let t = Date.parse(`${day}T03:00:00+09:00`);
  while (position(new Date(t), lat, lon).alt + 0.833 + FAR < low) t += TEN;
  const seen = (ms: number) => { const p = position(new Date(ms), lat, lon); return p.alt + 0.833 > skyline(p.az); };
  while (!seen(t) && t < Date.parse(`${day}T12:00:00+09:00`)) t += 60_000;
  return new Date(t);
}

export function sunset(day: string, lat: number, lon: number) {
  const time = vanish(day, lat, lon, () => 0, 0);
  return { time, az: position(time, lat, lon).az };
}

// toLocaleTimeString은 느려서, 밀 때마다 부르면 휴대폰에서 끊긴다
export const hm = (t: Date) => new Date(t.getTime() + 9 * 36e5).toISOString().slice(11, 16);
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

// 휴대폰 나침반은 자석 북쪽 기준이다. 국내 편각은 서쪽 약 8~9도.
export const trueNorth = (magnetic: number) => (magnetic - 8.5 + 360) % 360;

/** 새 값 쪽으로 4분의 1만 옮긴다. 손떨림과 센서 잡음을 줄인다. */
export const ease = (from: number, to: number) => (from + (((to - from + 540) % 360) - 180) / 4 + 360) % 360;

/** deviceorientationabsolute 값에서 휴대폰 뒷면이 향하는 방위 */
export function heading(alpha: number, beta: number, gamma: number) {
  const z = alpha * rad, x = beta * rad, y = gamma * rad;
  const vx = -Math.cos(z) * Math.sin(y) - Math.sin(z) * Math.sin(x) * Math.cos(y);
  const vy = -Math.sin(z) * Math.sin(y) + Math.cos(z) * Math.sin(x) * Math.cos(y);
  if (Math.hypot(vx, vy) < 0.3) return (360 - alpha) % 360;
  return (Math.atan2(vx, vy) / rad + 360) % 360;
}
