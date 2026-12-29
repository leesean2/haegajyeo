import { all, SITE } from "../lib/data.ts";
export default function sitemap() {
  return ["", ...all.map((p) => `/p/${p.id}`)].map((p) => ({ url: `${SITE}${p}/` }));
}
export const dynamic = "force-static";
