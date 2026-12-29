// 장소마다 수평선을 한 번 계산해 data/horizon.json에 둔다. 장소를 바꿨을 때만 다시 돌린다.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { AZ, horizon, sampler, tileUrl } from "../lib/terrain.ts";

const height = sampler(async (z, x, y) => {
  const res = await fetch(tileUrl(z, x, y), { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} ${tileUrl(z, x, y)}`);
  const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).raw().toBuffer({ resolveWithObject: true });
  return { data, channels: info.channels };
});
const places: { id: string; lat: number; lon: number }[] = JSON.parse(await readFile("data/places.json", "utf8"));
const out: Record<string, number[][]> = {};
for (const p of places) out[p.id] = (await horizon(p.lat, p.lon, AZ, height)).map((q) => [q.deg, q.km, q.m]);
await writeFile("data/horizon.json", JSON.stringify(out));
console.log(`${places.length}곳 계산`);
