// 방위마다 지평선의 올려본각을 높이 타일(AWS Terrain Tiles, Terrarium)로 구한다. 서버와 브라우저가 함께 쓴다.
const R = 6371000, rad = Math.PI / 180;

export type Point = { az: number; deg: number; km: number; m: number };
export type Height = (lat: number, lon: number, zoom: number) => Promise<number>;
export const tileUrl = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

/** 타일 픽셀(RGB 또는 RGBA)을 읽는 함수로 높이 함수를 만든다. */
export function sampler(load: (z: number, x: number, y: number) => Promise<{ data: ArrayLike<number>; channels: number }>): Height {
  const cache = new Map<string, ReturnType<typeof load>>();
  return async (lat, lon, z) => {
    const n = 2 ** z, p = lat * rad;
    const fx = ((lon + 180) / 360) * n, fy = ((1 - Math.asinh(Math.tan(p)) / Math.PI) / 2) * n;
    const x = Math.floor(fx), y = Math.floor(fy), key = `${z}/${x}/${y}`;
    if (!cache.has(key)) cache.set(key, load(z, x, y));
    const { data, channels } = await cache.get(key)!;
    const i = (Math.floor((fy - y) * 256) * 256 + Math.floor((fx - x) * 256)) * channels;
    return data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
  };
}

export async function horizon(lat: number, lon: number, azimuths: number[], height: Height, ground?: number): Promise<Point[]> {
  // 높이 타일은 산꼭대기를 뭉툭하게 만들어, 알려진 높이가 있으면 그것을 쓴다
  const eye = Math.max(ground ?? (await height(lat, lon, 11)), 0) + 1.6;
  const ds: number[] = [];
  for (let d = 300; d < 2000; d += 100) ds.push(d);
  for (let d = 2000; d < 12000; d += 300) ds.push(d);
  // 높은 산에서는 60km보다 멀리 보인다. 바다 수평선까지 봐야 먼 땅을 바다로 잘못 세지 않는다
  for (let d = 12000; d <= Math.max(60000, Math.sqrt((2 * R * eye) / 0.87)); d += 1000) ds.push(d);
  const out: Point[] = [];
  for (const az of azimuths) {
    let best = { deg: -Math.acos(R / (R + eye)) / rad, km: 0, m: 0 }; // 바다 수평선
    for (const d of ds) {
      const h = await height(lat + (d * Math.cos(az * rad)) / 111320, lon + (d * Math.sin(az * rad)) / (111320 * Math.cos(lat * rad)), d < 12000 ? 11 : d <= 60000 ? 9 : 7);
      if (h <= 2) continue;
      const deg = Math.atan((h - eye) / d - (d * 0.87) / (2 * R)) / rad; // 0.87: 지구 곡률에서 대기 굴절을 뺀 몫
      if (deg > best.deg) best = { deg, km: d / 1000, m: h };
    }
    out.push({ az, deg: Math.round(best.deg * 100) / 100, km: Math.round(best.km * 10) / 10, m: Math.round(best.m) });
  }
  return out;
}

export type Kind = "바다" | "낮은 땅" | "산·섬";
export const kind = (p: Point): Kind => (p.km === 0 ? "바다" : p.deg > 0.8 ? "산·섬" : "낮은 땅");
export const AZ = Array.from({ length: 360 }, (_, i) => i);
