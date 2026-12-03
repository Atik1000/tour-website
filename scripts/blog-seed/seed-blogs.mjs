#!/usr/bin/env node
// Create the blog posts in blogs.json through the admin API (the same calls the
// admin panel's "Create blog" form makes). Posts whose slug already exists are
// skipped, so the script is safe to run twice.
//
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' node scripts/blog-seed/seed-blogs.mjs
//   ... node scripts/blog-seed/seed-blogs.mjs --dry-run     # show what would be created
//
// Optional: API_BASE_URL (default https://api.cityrometickets.com/api/v1)

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../public");
const API = (process.env.API_BASE_URL || "https://api.cityrometickets.com/api/v1").replace(/\/$/, "");
const dryRun = process.argv.includes("--dry-run");

const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const describe = (body) => {
  if (!body || typeof body !== "object") return String(body ?? "");
  return Object.entries(body)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : value}`)
    .join("; ");
};

async function login() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (an admin panel login) before running.");
  }
  const response = await fetch(`${API}/admin/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access) throw new Error(`Login failed (${response.status}): ${describe(body)}`);
  return body.access;
}

/** Slugs of every blog the API already has, drafts included. */
async function existingSlugs(token) {
  const slugs = new Set();
  for (let page = 1; page <= 50; page++) {
    const response = await fetch(`${API}/tour/blog/?page=${page}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) throw new Error(`Could not list blogs (${response.status}).`);
    const body = await response.json();
    for (const blog of body.results || []) slugs.add(blog.slug);
    if (!body.next || !(body.results || []).length) break;
  }
  return slugs;
}

async function createBlog(token, blog) {
  const imagePath = path.join(publicDir, blog.cover_image);
  const image = await readFile(imagePath);
  const form = new FormData();
  form.append("title", blog.title);
  form.append("slug", blog.slug);
  form.append("excerpt", blog.excerpt);
  form.append("content", blog.content);
  form.append("author", blog.author);
  form.append("category", blog.category);
  form.append("is_published", "true");
  form.append(
    "cover_image",
    new Blob([image], { type: MIME[path.extname(imagePath).toLowerCase()] || "application/octet-stream" }),
    path.basename(imagePath),
  );
  const response = await fetch(`${API}/tour/blog/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${response.status}: ${describe(body)}`);
  return body;
}

const blogs = JSON.parse(await readFile(path.join(here, "blogs.json"), "utf8"));
console.log(`${dryRun ? "[dry run] " : ""}${blogs.length} posts in blogs.json → ${API}`);

const token = dryRun ? null : await login();
const existing = await existingSlugs(token);
let created = 0;
let failed = 0;

for (const blog of blogs) {
  if (existing.has(blog.slug)) {
    console.log(`  skip    ${blog.slug} (already exists)`);
    continue;
  }
  if (dryRun) {
    await readFile(path.join(publicDir, blog.cover_image)); // fails loudly if the image is missing
    console.log(`  create  ${blog.slug} — "${blog.title}"`);
    continue;
  }
  try {
    const saved = await createBlog(token, blog);
    created++;
    console.log(`  created ${saved.slug || blog.slug}`);
  } catch (error) {
    failed++;
    console.error(`  FAILED  ${blog.slug}: ${error.message}`);
  }
}

if (!dryRun) console.log(`Done: ${created} created, ${failed} failed.`);
process.exitCode = failed > 0 ? 1 : 0;
