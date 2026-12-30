// In-memory responses for both Next server rendering and browser requests.
import { createServer } from "node:http";
const author = { id: 1, username: "Alex", image_path: "/avatar", image_file: null };
const posts = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  title: i ? "Article " + (i + 1) : "Getting started with TypeScript",
  content: i
    ? "Original plain text."
    : "## Setup\n\nA **short** guide to compilers.\n\n```js\nconst x = 1;\n```",
  author: i === 1 ? { ...author, id: 2, username: "Sam" } : author,
  user_id: i === 1 ? 2 : 1,
  date_posted: new Date(Date.UTC(2026, 3, 15 - i)).toISOString(),
}));

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:38742");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, PATCH, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  function send(data, status = 200) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  }
  if (req.method === "OPTIONS" || pathname === "/") return send({});
  if (pathname === "/avatar") {
    res.writeHead(200, { "Content-Type": "image/svg+xml" });
    return res.end(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#6366f1"/></svg>',
    );
  }
  if (pathname === "/api/users/1" && req.method === "GET")
    return send({ ...author, email: "alex@example.test" });
  if (pathname === "/api/users/me") return send({ ...author, email: "alex@example.test" });
  if (pathname === "/api/users/1/posts") return send(posts.filter((p) => p.user_id === 1));
  if (pathname === "/api/posts" && req.method === "GET") {
    const skip = Number(searchParams.get("skip") ?? 0),
      limit = Number(searchParams.get("limit") ?? 10);
    return send({
      posts: posts.slice(skip, skip + limit),
      total: posts.length,
      skip,
      limit,
      has_more: skip + limit < posts.length,
    });
  }
  const index = posts.findIndex((p) => pathname === "/api/posts/" + p.id);
  if (req.method === "GET") return index >= 0 ? send(posts[index]) : send({}, 404);
  if (req.headers.authorization !== "Bearer fixture" || (index >= 0 && posts[index].user_id !== 1))
    return send({}, 403);
  if (index >= 0 && req.method === "DELETE") {
    posts.splice(index, 1);
    return send(null, 204);
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const data = JSON.parse(raw);
  if (req.method === "POST" && pathname === "/api/posts") {
    const post = { ...data, author, user_id: 1, id: 100, date_posted: new Date().toISOString() };
    posts.unshift(post);
    return send(post, 201);
  }
  if (index >= 0 && req.method === "PATCH") return send(Object.assign(posts[index], data));
  send({}, 404);
}).listen(38741, "127.0.0.1");
