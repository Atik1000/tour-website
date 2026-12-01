// app/sitemap.ts
import type { MetadataRoute } from "next";
import { getBlogs } from "@/services/blogService";

// Blog posts from the API; the sitemap still builds when the API is down.
async function getBlogPaths(): Promise<string[]> {
  try {
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Blog API timed out")), 5000));
    const data = await Promise.race([getBlogs(), timeout]);
    return data.results.map((blog) => `/blog/${blog.slug}`);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://cityrometickets.com";

  const staticPages = [
    "",
    "/tour",
    "/about-us",
    "/contact",
    "/blog/first-time-rome",
    "/blog/rome-travel-tips",
  ];

  const blogPaths = (await getBlogPaths()).filter((path) => !staticPages.includes(path));

  return [...staticPages, ...blogPaths].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.8,
  }));
}
