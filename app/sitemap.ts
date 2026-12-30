import { all, asked, SITE, topics } from "../lib/data.ts";
export default function sitemap() {
  return ["", ...all.map((p) => `/p/${p.id}`), ...asked.map((q) => `/q/${q.slug}`), ...topics.map((t) => `/c/${t.key}`)].map((p) => ({ url: `${SITE}${p}/` }));
}
export const dynamic = "force-static";
