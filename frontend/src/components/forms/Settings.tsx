"use client";

import { useEffect, useState } from "react";
import { appearance, editorOptions, type Preferences } from "@/lib/utils/preferences";
import { usePreferences } from "@/providers/PreferencesProvider";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { ProfileForm } from "./ProfileForm";
import { ProfilePictureForm } from "./ProfilePictureForm";

const labels: Record<keyof Preferences, string> = {
  theme: "Theme",
  readingSize: "Article text",
  readingWidth: "Reading width",
  reduceMotion: "Motion",
  startMode: "Open editor in",
  editorSize: "Font size (px)",
  lineHeight: "Line height",
  lineNumbers: "Line numbers",
  wrap: "Wrap long lines",
  sync: "Sync preview to editor scroll",
};

function Options({ editor }: { editor: boolean }) {
  const { values, update } = usePreferences();
  const options = editor ? editorOptions : appearance;
  return (
    <>
      <p className="text-sm text-muted">Changes apply immediately and are saved in this browser.</p>
      {Object.entries(options).map(([name, choices]) => {
        const key = name as keyof Preferences;
        return (
          <label
            key={key}
            className="flex items-center justify-between gap-4 border-t border-border pt-4 text-sm"
          >
            {labels[key]}
            <select
              className="rounded-lg border border-border bg-background p-2"
              value={values[key]}
              onChange={(e) => update(key, e.target.value)}
            >
              {choices.map((choice: string) => (
                <option key={choice}>{choice}</option>
              ))}
            </select>
          </label>
        );
      })}
    </>
  );
}

const sections = ["Profile", "Security", "Appearance", "Editor"];
export function Settings() {
  const [tab, setTab] = useState("Profile");
  useEffect(() => {
    function changed() {
      return document.querySelector('[data-unsaved="true"]');
    }
    function leave(e: BeforeUnloadEvent) {
      if (changed()) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    function follow(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !(e.target instanceof Element) ||
        !e.target.closest("a[href]")
      )
        return;
      if (changed() && !confirm("Leave settings and discard unsaved changes?")) e.preventDefault();
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", follow, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", follow, true);
    };
  }, []);
  return (
    <div className="mt-8 grid items-start gap-6 md:grid-cols-[12rem_1fr]">
      <nav
        aria-label="Account sections"
        className="grid grid-cols-2 gap-1 sm:grid-cols-4 md:grid-cols-1"
      >
        {sections.map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className="rounded-lg px-4 py-2.5 text-left text-sm font-medium text-muted hover:text-foreground aria-pressed:bg-surface-hover aria-pressed:text-foreground"
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="min-w-0 rounded-2xl border border-border bg-surface p-5 sm:p-8">
        <section hidden={tab !== "Profile"} className="space-y-5">
          <h2 className="text-lg font-semibold">Profile picture</h2>
          <ProfilePictureForm />
          <h2 className="border-t border-border pt-6 text-lg font-semibold">Profile</h2>
          <ProfileForm />
        </section>
        <section hidden={tab !== "Security"} className="space-y-5">
          <h2 className="text-lg font-semibold">Change password</h2>
          <ChangePasswordForm />
        </section>
        {(tab === "Editor" || tab === "Appearance") && (
          <section className="space-y-5">
            <h2 className="text-lg font-semibold">{tab}</h2>
            <Options editor={tab === "Editor"} />
          </section>
        )}
      </div>
    </div>
  );
}
