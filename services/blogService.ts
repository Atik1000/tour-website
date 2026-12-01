import { API_BASE_URL } from "./authService";

export interface Blog {
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    cover_image: string | null;
    author: string;
    category: string;
    is_published: boolean;
    published_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface BlogResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Blog[];
}

export interface BlogFilterParams {
    page?: number;
    search?: string;
}

// Blog pages are rendered on the server too; cache API reads for a few minutes there.
const REVALIDATE_SECONDS = 300;

export async function getBlogs(params: BlogFilterParams = {}): Promise<BlogResponse> {
    const queryParams = new URLSearchParams();
    queryParams.append("page", (params.page || 1).toString());
    if (params.search) queryParams.append("search", params.search);

    const response = await fetch(`${API_BASE_URL}/tour/blog/?${queryParams.toString()}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.message || "Failed to fetch blogs");
    }

    const data: BlogResponse = await response.json();
    return { ...data, results: (data.results || []).filter((blog) => blog.is_published !== false) };
}

export async function getBlogBySlug(slug: string): Promise<Blog> {
    const response = await fetch(`${API_BASE_URL}/tour/blog/${encodeURIComponent(slug)}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || errorData.message || "Failed to fetch blog");
    }

    return response.json();
}

export function formatBlogDate(blog: Blog): string {
    const date = new Date(blog.published_at || blog.created_at);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
