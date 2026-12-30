import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/providers/FeedbackProvider";
import { draftBackup, parseBackup, saveCopy, storageError } from "./drafts";
import { downloadFile } from "./files";

export function DraftBackup({
  userId,
  count,
  refresh,
}: {
  userId: number;
  count: number;
  refresh: () => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const notify = useFeedback();
  function download() {
    try {
      downloadFile("devdraft-drafts.json", draftBackup(userId), "application/json");
    } catch {
      notify({ message: "Unable to back up drafts. Check your browser storage.", error: true });
    }
  }
  async function restore(file: File) {
    let drafts;
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error("Backup exceeds 25 MB.");
      drafts = parseBackup(await file.text(), userId);
    } catch {
      notify({
        message: "Choose a valid DevDraft JSON backup for this account (up to 25 MB).",
        error: true,
      });
      return;
    }
    if (
      !confirm(
        "Restore " +
          drafts.length +
          " drafts as new local copies? Existing drafts and articles will stay unchanged.",
      )
    )
      return;
    let restored = 0;
    try {
      for (const draft of drafts) {
        saveCopy(userId, draft);
        restored++;
      }
      notify({ message: "Restored " + restored + " local drafts." });
    } catch (err) {
      notify({
        message: "Restored " + restored + " of " + drafts.length + ". " + storageError(err),
        error: true,
      });
    }
    refresh();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" disabled={!count} onClick={download}>
        Back up drafts
      </Button>
      <Button size="sm" variant="ghost" onClick={() => picker.current?.click()}>
        Restore backup
      </Button>
      <input
        type="file"
        hidden
        aria-label="Draft backup file"
        accept=".json"
        ref={picker}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void restore(file);
        }}
      />
    </div>
  );
}
