import type { MetadataRoute } from "next";
import { station } from "@/content/station";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${station.url}/sitemap.xml` };
}
