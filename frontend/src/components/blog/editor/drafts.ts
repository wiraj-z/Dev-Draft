import type { PostCreateData } from "@/types/blog";

export type LocalDraft = PostCreateData & {
  savedAt?: string;
};
export type DraftEntry = LocalDraft & { key: string; postId?: number; href: string };

export function validDraftId(id: unknown): id is string {
  return typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
}

function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function newDraftPath() {
  return "/post-create/create?draft=" + newId();
}

// Keep the original "new" slot and numeric edit keys readable.
export function draftKey(userId: number, postId?: number, id?: string) {
  const slot = postId ?? (validDraftId(id) ? "new-" + id : "new");
  return `devdraft:draft:${userId}:${slot}`;
}

export function readDraft(key: string): {
  draft?: LocalDraft;
  failed?: boolean;
  snapshot?: string;
} {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return {};
    const draft = JSON.parse(value);
    if (typeof draft?.title === "string" && typeof draft.content === "string") {
      const { title, content, savedAt } = draft;
      return {
        snapshot: value,
        draft: {
          title,
          content,
          savedAt:
            typeof savedAt === "string" && Number.isFinite(Date.parse(savedAt))
              ? savedAt
              : undefined,
        },
      };
    }
  } catch {
    // Storage can be unavailable or contain incomplete entries.
  }
  return { failed: true };
}

export function listDrafts(userId: number) {
  const drafts: DraftEntry[] = [];
  const prefix = `devdraft:draft:${userId}:`;
  let failed = false;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      const slot = key.slice(prefix.length);
      const id = slot.startsWith("new-") ? slot.slice(4) : undefined;
      const postId = /^[1-9]\d*$/.test(slot) ? Number(slot) : undefined;
      if (!postId && slot !== "new" && !validDraftId(id)) continue;
      const result = readDraft(key);
      if (result.failed) failed = true;
      if (!result.draft) continue;
      const href = postId
        ? "/post-create/edit/" + postId
        : "/post-create/create" + (id ? "?draft=" + id : "");
      drafts.push({ ...result.draft, key, postId, href });
    }
  } catch {
    failed = true;
  }
  return { drafts, failed };
}

// Check immediately before writing, including while a storage event is still queued.
export function writeDraft(key: string, expected: string | null, value: PostCreateData | null) {
  if (localStorage.getItem(key) !== expected) return { conflict: true } as const;
  const snapshot = value
    ? JSON.stringify({
        title: value.title,
        content: value.content,
        savedAt: new Date().toISOString(),
      })
    : null;
  if (snapshot === null) localStorage.removeItem(key);
  else localStorage.setItem(key, snapshot);
  return { conflict: false, snapshot } as const;
}

export function saveCopy(userId: number, draft: PostCreateData) {
  const id = newId();
  const result = writeDraft(draftKey(userId, undefined, id), null, draft);
  if (result.conflict) throw new Error("Could not allocate a new draft.");
  return "/post-create/create?draft=" + id;
}

export function draftBackup(userId: number) {
  const { drafts, failed } = listDrafts(userId);
  if (failed || !drafts.length) throw new Error("Could not read all local drafts.");
  return JSON.stringify({
    version: 1,
    userId,
    drafts: drafts.map(({ title, content }) => ({ title, content })),
  });
}

export function parseBackup(raw: string, userId: number): PostCreateData[] {
  const data = JSON.parse(raw);
  if (
    data?.version !== 1 ||
    data.userId !== userId ||
    !Array.isArray(data.drafts) ||
    !data.drafts.length ||
    !data.drafts.every(
      (d: unknown) =>
        d &&
        typeof d === "object" &&
        "title" in d &&
        typeof d.title === "string" &&
        "content" in d &&
        typeof d.content === "string",
    )
  )
    throw new Error("Choose a valid DevDraft backup for this account.");
  return data.drafts.map(({ title, content }: PostCreateData) => ({ title, content }));
}

export function storageError(error: unknown) {
  return error instanceof DOMException && error.name === "QuotaExceededError"
    ? "Browser storage is full. Export your work before leaving."
    : "Local save failed. Export your work before leaving.";
}
