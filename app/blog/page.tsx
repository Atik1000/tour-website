"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, Loader2 } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { getBlogs, formatBlogDate } from "@/services/blogService"
import { mediaUrl } from "@/lib/media"

type BlogCard = {
  id: number;
  title: string;
  excerpt: string;
  image: string;
  date: string;
  category: string;
  slug: string;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

const BlogIndex = () => {
  // Blog posts are written in the admin panel and loaded from the API.
  const [blogs, setBlogs] = useState<BlogCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBlogs()
      .then((data) => {
        setBlogs(
          data.results.map((blog) => ({
            id: blog.id,
            title: blog.title,
            excerpt: blog.excerpt,
            image: mediaUrl(blog.cover_image) || "/images/carousel1.jpg",
            date: formatBlogDate(blog),
            category: blog.category,
            slug: `/blog/${blog.slug}`,
          }))
        );
      })
      .catch((error) => console.error("Failed to load blogs", error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#051036] flex flex-col">
        <Navbar />
      {/* Hero Section */}
      <section className="relative h-40 sm:h-44 md:h-52 w-full overflow-hidden mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h1 className="font-heading text-3xl font-semibold text-foreground mb-4">
              Travel Blog
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Ticket tips, itinerary ideas, and local insights to help you
              explore Italy smoothly—without wasting time in long lines.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Blog Grid */}
      <section className="pb-20 ">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {loading && (
            <div className="flex justify-center py-16" role="status" aria-label="Loading blog posts">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
            </div>
          )}
          {!loading && blogs.length === 0 && (
            <p className="py-16 text-center text-muted-foreground">
              No blog posts yet. Please check back soon.
            </p>
          )}
          {blogs.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {blogs.map((blog) => (
              <motion.article
                key={blog.id}
                variants={itemVariants}
                className="group bg-card rounded-2xl overflow-hidden shadow-card card-hover"
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={blog.image}
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/images/carousel1.jpg"; }}
                    alt={blog.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-[#ff5533] hover:bg-[#ff5533]/90 text-white text-xs font-semibold rounded-full">
                      {blog.category}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-center gap-2 text-muted-foreground text-sm mb-3">
                    <Calendar className="w-4 h-4" />
                    <span>{blog.date}</span>
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-3 group-hover:text-accent transition-colors duration-300">
                    {blog.title}
                  </h3>
                  <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                    {blog.excerpt}
                  </p>
                  <Link
                    href={blog.slug}
                    className="inline-flex items-center gap-2 text-accent font-medium text-sm hover:gap-3 transition-all duration-300"
                  >
                    Read More <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </motion.div>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default BlogIndex;