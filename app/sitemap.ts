import { places, SITE } from "../lib/data.ts";
export default function sitemap() {
  return ["", ...places.map((p) => `/p/${p.id}`)].map((p) => ({ url: `${SITE}${p}/` }));
}
export const dynamic = "force-static";
