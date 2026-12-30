export function safeUrl(value: string, key: string) {
  if (!value || /[\p{Cc}\\]/u.test(value)) return;
  try {
    const { protocol } = new URL(value, "https://devdraft.invalid");
    if (
      protocol === "https:" ||
      protocol === "http:" ||
      (key === "href" && protocol === "mailto:")
    ) {
      return value;
    }
  } catch {
    // Leave malformed destinations inert.
  }
}
