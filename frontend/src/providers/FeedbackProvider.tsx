"use client";

import { useState, useEffect, createContext, useContext, type ReactNode } from "react";
import { CheckCircle, CircleAlert, WifiOff, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Notice = { message: string; error?: boolean };
const Feedback = createContext<(notice: Notice) => void>(() => {});
export const useFeedback = () => useContext(Feedback);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [notice, notify] = useState<Notice | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (!notice || notice.error) return;
    const timeout = setTimeout(() => notify(null), 5000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const style =
    "pointer-events-auto flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm shadow-xl";
  return (
    <Feedback.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-12 z-50 mx-auto grid max-w-sm gap-2">
        {offline && (
          <div role="status" className={style}>
            <WifiOff size={16} />
            You’re offline. Reconnect to publish.
          </div>
        )}
        {notice && (
          <div
            role={notice.error ? "alert" : "status"}
            className={cn(style, notice.error && "text-red-400")}
          >
            {notice.error ? (
              <CircleAlert className="shrink-0" size={17} />
            ) : (
              <CheckCircle className="shrink-0 text-brand-200" size={17} />
            )}
            {notice.message}
            <button
              onClick={() => notify(null)}
              aria-label="Dismiss notification"
              className="ml-auto p-1"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </Feedback.Provider>
  );
}
