import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Tag, User } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { getBlogBySlug, formatBlogDate, type Blog } from "@/services/blogService";
import { mediaUrl } from "@/lib/media";

type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

// Blog content is plain text: a blank line starts a new paragraph,
// "## " starts a heading and "- " starts a bullet.
function parseContent(content: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join("\n") });
    if (list.length) blocks.push({ type: "list", items: list });
    paragraph = [];
    list = [];
  };

  for (const rawLine of (content || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ type: "heading", text: line.slice(3).trim() });
    } else if (line.startsWith("- ")) {
      if (paragraph.length) flush();
      list.push(line.slice(2).trim());
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

async function loadBlog(slug: string): Promise<Blog | null> {
  try {
    const blog = await getBlogBySlug(slug);
    return blog.is_published === false ? null : blog;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const blog = await loadBlog(slug);
  if (!blog) return { title: "Blog Post Not Found | City Rome Tickets", robots: { index: false, follow: true } };

  const image = mediaUrl(blog.cover_image);
  // Posts without an excerpt still need a description of their own.
  const description = blog.excerpt?.trim() || `Read "${blog.title}" on the City Rome Tickets travel blog.`;
  return {
    title: `${blog.title} | City Rome Tickets`,
    description,
    alternates: { canonical: `https://cityrometickets.com/blog/${blog.slug}` },
    openGraph: {
      title: blog.title,
      description,
      type: "article",
      publishedTime: blog.published_at || blog.created_at,
      authors: blog.author ? [blog.author] : undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const blog = await loadBlog(slug);
  if (!blog) notFound();

  const cover = mediaUrl(blog.cover_image) || "/images/carousel1.jpg";
  const date = formatBlogDate(blog);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative h-[50vh] md:h-[60vh] overflow-hidden">
          <img src={cover} alt={blog.title} className="w-full h-full object-cover" />
        </section>

        {/* Content */}
        <section className="py-10 bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              <article className="lg:col-span-8">
                <h1 className="font-heading text-3xl font-semibold mb-4">{blog.title}</h1>

                <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
                  {blog.author && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4" />
                      <span>{blog.author}</span>
                    </div>
                  )}
                  {date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{date}</span>
                    </div>
                  )}
                  {blog.category && (
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      <span>{blog.category}</span>
                    </div>
                  )}
                </div>

                <div className="prose prose-lg max-w-none mt-10">
                  {parseContent(blog.content).map((block, index) =>
                    block.type === "heading" ? (
                      <h2 key={index} className="text-2xl font-semibold mt-10 mb-4">{block.text}</h2>
                    ) : block.type === "list" ? (
                      <ul key={index} className="list-disc pl-6 space-y-2 text-muted-foreground mb-6">
                        {block.items.map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    ) : (
                      <p key={index} className="text-muted-foreground mb-6 whitespace-pre-line">{block.text}</p>
                    )
                  )}
                </div>

                {/* Back */}
                <div className="mt-12 pt-8 border-t">
                  <Link href="/blog">
                    <Button variant="outline" className="gap-2">
                      <ArrowLeft className="w-4 h-4" />
                      Back to Blog
                    </Button>
                  </Link>
                </div>
              </article>

              {/* Sidebar */}
              <aside className="lg:col-span-4">
                <div className="lg:sticky lg:top-28 space-y-8">
                  <div className="bg-card rounded-2xl p-6">
                    <h3 className="text-lg font-semibold mb-4">About the Author</h3>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-semibold">{blog.author || "Team Cityrometickets"}</p>
                        <p className="text-sm text-muted-foreground">Rome Travel Experts</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-charcoal rounded-2xl p-6 text-center">
                    <h3 className="text-xl font-semibold text-soft-white mb-3">
                      Plan Your Rome Trip
                    </h3>
                    <p className="text-soft-white/70 text-sm mb-4">
                      Book tickets and tours to skip the lines and save time.
                    </p>
                    <Link href="/tour">
                      <Button variant="secondary" className="w-full">
                        Browse Tickets
                      </Button>
                    </Link>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
