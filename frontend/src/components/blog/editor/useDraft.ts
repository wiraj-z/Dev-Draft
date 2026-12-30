import { useEffect, useRef, useState } from "react";
import type { PostCreateData } from "@/types/blog";

export function draftKey(userId: number, postId?: number) {
  return `devdraft:draft:${userId}:${postId ?? "new"}`;
}

type Traversal = Event & {
  navigationType: string;
  destination: { sameDocument: boolean; url: string; index: number };
};

const leaveMessage = "Leave the editor with unpublished changes?";

function readDraft(key: string): { draft?: PostCreateData; failed?: boolean } {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return {};
    const draft = JSON.parse(value);
    if (typeof draft?.title === "string" && typeof draft.content === "string") return { draft };
  } catch {
    // Storage may be disabled or contain an incomplete entry.
  }
  return { failed: true };
}

function changed(a: PostCreateData, b: PostCreateData) {
  return a.title !== b.title || a.content !== b.content;
}

// The parent keys this session by both account and post. No writes until
// the published baseline is loaded and recovery has been resolved.
export function useDraft(key: string, baseline: PostCreateData, editing: boolean) {
  const [local] = useState(() => readDraft(key));
  const [pending, setPending] = useState(
    editing && !!local.draft && changed(local.draft, baseline),
  );
  const [title, setTitle] = useState(
    pending ? baseline.title : (local.draft?.title ?? baseline.title),
  );
  const [content, setContent] = useState(
    pending ? baseline.content : (local.draft?.content ?? baseline.content),
  );
  const cleanStatus = editing ? "Published" : "New draft";
  const [status, setStatus] = useState(
    local.failed
      ? "Local storage unavailable"
      : local.draft && changed(local.draft, baseline)
        ? "Draft restored locally"
        : cleanStatus,
  );
  const dirty = changed({ title, content }, baseline);
  const published = useRef(false);
  const last = useRef(local.draft ?? baseline);
  const flush = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (pending || published.current) return;
    const value = { title, content };
    if (!changed(value, last.current)) {
      setStatus((previous) => {
        if (previous === "Local storage unavailable" || previous === "Draft restored locally")
          return previous;
        return dirty ? "Saved locally" : cleanStatus;
      });
      return;
    }

    function save() {
      flush.current = null;
      if (published.current) return;
      try {
        if (dirty) localStorage.setItem(key, JSON.stringify(value));
        else localStorage.removeItem(key);
        last.current = value;
        setStatus(dirty ? "Saved locally" : cleanStatus);
      } catch {
        setStatus("Local save failed");
      }
    }
    if (!dirty) {
      save();
      return;
    }
    setStatus("Saving locally…");
    flush.current = save;
    const timer = setTimeout(() => flush.current?.(), 350);
    return () => {
      clearTimeout(timer);
      flush.current = null;
    };
  }, [key, title, content, dirty, pending, cleanStatus]);

  useEffect(() => {
    function save() {
      flush.current?.();
    }
    function beforeUnload(e: BeforeUnloadEvent) {
      if (!dirty || published.current) return;
      save();
      e.preventDefault();
      e.returnValue = "";
    }
    const path = location.pathname;
    // A same-document history traversal bypasses both Link and beforeunload.
    const navigation = (
      window as Window & {
        navigation?: EventTarget & { currentEntry: { index: number } };
      }
    ).navigation;
    function navigate(event: Event) {
      const { navigationType, destination } = event as Traversal;
      if (
        !dirty ||
        published.current ||
        navigationType !== "traverse" ||
        !destination.sameDocument ||
        new URL(destination.url).pathname === path
      )
        return;
      save();
      if (window.confirm(leaveMessage)) return;
      if (event.cancelable) event.preventDefault();
      else {
        const delta = navigation!.currentEntry.index - destination.index;
        setTimeout(() => history.go(delta), 0);
      }
    }
    function popstate(e: PopStateEvent) {
      if (!dirty || published.current || path === location.pathname) return;
      save();
      if (!window.confirm(leaveMessage)) {
        e.stopImmediatePropagation();
        history.forward();
      }
    }
    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", beforeUnload);
    if (navigation) navigation.addEventListener("navigate", navigate);
    else window.addEventListener("popstate", popstate, true);
    return () => {
      window.removeEventListener("pagehide", save);
      window.removeEventListener("beforeunload", beforeUnload);
      navigation?.removeEventListener("navigate", navigate);
      window.removeEventListener("popstate", popstate, true);
    };
  }, [dirty]);

  function allowLeave() {
    if (!dirty || published.current) return true;
    flush.current?.();
    return window.confirm(leaveMessage);
  }

  function recover(restore: boolean) {
    if (restore && local.draft) {
      setTitle(local.draft.title);
      setContent(local.draft.content);
    }
    setPending(false);
  }

  function complete() {
    published.current = true;
    flush.current = null;
    try {
      localStorage.removeItem(key);
    } catch {
      window.alert(
        "Published successfully, but the local draft could not be cleared on this device.",
      );
    }
  }

  return {
    title,
    setTitle,
    content,
    setContent,
    dirty,
    status,
    pending,
    recover,
    allowLeave,
    complete,
  };
}
