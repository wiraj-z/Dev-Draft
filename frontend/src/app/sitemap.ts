import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { paginationConfig } from "@/config/pagination";
import { getPosts } from "@/lib/api/posts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls = new Set(["/", "/blog"]);
  let skip = 0;
  const limit = paginationConfig.maxPageSize;
  // Only public articles and authors belong in the index. Keep each response bounded.
  while (urls.size < 50000) {
    const page = await getPosts({ skip, limit });
    for (const post of page.posts) {
      urls.add("/blog/" + post.id);
      urls.add("/users/" + post.author.id + "/posts");
    }
    skip += page.posts.length;
    if (!page.has_more || !page.posts.length || skip >= page.total) break;
  }
  return Array.from(urls)
    .slice(0, 50000)
    .map((path) => ({ url: new URL(path, siteConfig.url).href }));
}
