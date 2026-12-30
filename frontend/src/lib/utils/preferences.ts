export const preferencesKey = "devdraft:preferences";
export const appearance = {
  theme: ["Dark", "Light", "System"],
  readingSize: ["Default", "Compact", "Large"],
  readingWidth: ["Default", "Narrow"],
  reduceMotion: ["System", "Reduce"],
} as const;
export const editorOptions = {
  startMode: ["Write", "Split", "Preview"],
  editorSize: ["16", "14", "18", "20"],
  lineHeight: ["1.85", "1.5", "2"],
  lineNumbers: ["Off", "On"],
  wrap: ["On", "Off"],
  sync: ["Off", "On"],
} as const;
const options = { ...appearance, ...editorOptions };
export type Preferences = { [K in keyof typeof options]: (typeof options)[K][number] };

export function parsePreferences(raw: string | null): Preferences {
  let value: Record<string, string> | undefined;
  try {
    value = JSON.parse(raw ?? "{}");
  } catch {
    /* Use defaults for invalid entries. */
  }
  return Object.fromEntries(
    Object.entries(options).map(([key, choices]) => {
      const selected = value?.[key];
      return [key, (choices as readonly string[]).includes(selected ?? "") ? selected : choices[0]];
    }),
  ) as Preferences;
}
