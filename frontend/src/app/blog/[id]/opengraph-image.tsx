import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { getPost } from "@/lib/api/posts";
import { readingStats } from "@/lib/utils/reading";

export const alt = "DevDraft article";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ArticleImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(Number(id));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        background: "#0a0a0c",
        color: "#fafafa",
      }}
    >
      <div style={{ display: "flex", fontSize: 36, color: "#c7d2fe" }}>{siteConfig.name}</div>
      <div
        style={{
          display: "flex",
          fontWeight: 700,
          fontSize: post.title.length > 65 ? 58 : 72,
          letterSpacing: -2,
          lineHeight: 1.1,
          wordBreak: "break-word",
        }}
      >
        {post.title}
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#a1a1aa" }}>
        {post.author.username} · {readingStats(post.content).minutes} min read
      </div>
    </div>,
    size,
  );
}
