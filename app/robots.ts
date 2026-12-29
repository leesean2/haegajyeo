import { SITE } from "../lib/data.ts";
export default function robots() {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
export const dynamic = "force-static";
