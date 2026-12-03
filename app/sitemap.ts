// app/sitemap.ts
import type { MetadataRoute } from "next";
import { API_BASE_URL } from "@/services/authService";

const baseUrl = "https://cityrometickets.com";

// Tours and blog posts come from the API, so the sitemap is rebuilt at most once an hour.
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];
type ChangeFrequency = Entry["changeFrequency"];

const staticPages: { path: string; priority: number; changeFrequency: ChangeFrequency }[] = [
  { path: "", priority: 1.0, changeFrequency: "daily" },
  { path: "/tour", priority: 0.9, changeFrequency: "daily" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/about-us", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms-and-conditions", priority: 0.3, changeFrequency: "yearly" },
  { path: "/legal-notice", priority: 0.3, changeFrequency: "yearly" },
];

/**
 * Walk a paginated API list. A failure must not break the sitemap, so it
 * returns whatever was read before the error (possibly nothing).
 */
async function fetchAll(path: string): Promise<any[]> {
  const items: any[] = [];
  try {
    // Hard page cap so a misbehaving `next` link can't spin forever.
    for (let page = 1; page <= 50; page++) {
      const response = await fetch(`${API_BASE_URL}${path}?page=${page}`, {
        headers: { "Content-Type": "application/json" },
        next: { revalidate },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) break;
      const data = await response.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      items.push(...results);
      if (!data?.next || results.length === 0) break;
    }
  } catch (error) {
    console.error(`sitemap: could not load ${path}`, error);
  }
  return items;
}

const dateOr = (value: unknown, fallback: Date): Date => {
  const date = typeof value === "string" ? new Date(value) : null;
  return date && !isNaN(date.getTime()) ? date : fallback;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [tours, blogs] = await Promise.all([fetchAll("/tour/plan/"), fetchAll("/tour/blog/")]);

  const staticEntries: MetadataRoute.Sitemap = staticPages.map((page) => ({
    url: `${baseUrl}${page.path}`,
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  const tourEntries: MetadataRoute.Sitemap = tours
    .filter((tour) => tour?.id != null && tour.is_active !== false)
    .map((tour) => ({
      url: `${baseUrl}/tour/${tour.id}`,
      lastModified: dateOr(tour.updated_at, now),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const blogEntries: MetadataRoute.Sitemap = blogs
    .filter((blog) => blog?.slug && blog.is_published !== false)
    .map((blog) => ({
      url: `${baseUrl}/blog/${encodeURIComponent(blog.slug)}`,
      lastModified: dateOr(blog.updated_at, now),
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  return [...staticEntries, ...tourEntries, ...blogEntries];
}
