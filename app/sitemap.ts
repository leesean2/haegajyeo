import { all, asked, SITE } from "../lib/data.ts";
export default function sitemap() {
  return ["", ...all.map((p) => `/p/${p.id}`), ...asked.map((q) => `/q/${q.slug}`)].map((p) => ({ url: `${SITE}${p}/` }));
}
export const dynamic = "force-static";
