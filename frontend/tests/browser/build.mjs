// Keep fixture URLs and generated Next.js types out of the normal frontend build.
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { once } from "node:events";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
mkdirSync(".next", { recursive: true });
const project = mkdtempSync(".next/browser-");

let stopping = false;
async function runNext(...args) {
  const child = spawn(process.execPath, [next, ...args], { cwd: project, stdio: "inherit" });
  const stop = () => {
    stopping = true;
    child.kill("SIGTERM");
  };
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  const [code, signal] = await once(child, "exit");
  process.off("SIGTERM", stop);
  process.off("SIGINT", stop);
  if (!stopping && code !== 0 && signal !== "SIGTERM") throw new Error(`Next.js ${args[0]} failed`);
}

try {
  for (const file of [
    "src",
    "public",
    "package.json",
    "tsconfig.json",
    "next.config.ts",
    "postcss.config.mjs",
  ]) {
    cpSync(file, project + "/" + file, { recursive: true });
  }
  await runNext("build");
  if (!stopping) await runNext("start", "-H", "127.0.0.1", "-p", "38742");
} finally {
  rmSync(project, { recursive: true, force: true });
}
