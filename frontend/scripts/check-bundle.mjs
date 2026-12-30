import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

// Include lazy chunks, counting each asset once. This is a build-wide budget,
// independent of the route or which editor features have been opened.
const root = ".next/static/chunks";
const chunks = readdirSync(root, { recursive: true }).filter((path) => /\.(js|css)$/.test(path));
if (!chunks.length) throw new Error("Run npm run build first.");
const sizes = chunks
  .map((path) => ({ path, bytes: gzipSync(readFileSync(join(root, path))).length }))
  .sort((a, b) => b.bytes - a.bytes);
const total = sizes.reduce((sum, { bytes }) => sum + bytes, 0);
const kib = (bytes) => (bytes / 1024).toFixed(1) + " KiB";
console.log("Total gzipped JS and CSS", kib(total));
for (const { path, bytes } of sizes.slice(0, 5)) console.log(path, kib(bytes));
if (total > 800 * 1024 || sizes[0].bytes > 230 * 1024) {
  console.error("Bundle exceeded the 800 KiB total or 230 KiB per-file gzip budget.");
  process.exitCode = 1;
}
