export function readingStats(content: string) {
  const words = content.match(/\S+/g)?.length ?? 0;
  return { words, minutes: Math.ceil(words / 220) };
}
