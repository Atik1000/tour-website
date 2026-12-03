// app/robots.ts
import type { MetadataRoute } from "next";

const baseUrl = "https://cityrometickets.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        // Private or per-user pages: nothing here is useful in search results.
        "/cart",
        "/checkout",
        "/settings",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
