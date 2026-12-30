export type RecentArticle = { id: number; title: string; section?: string };

export function recentArticles(userId?: number): RecentArticle[] {
  try {
    const list = JSON.parse(localStorage.getItem("devdraft:recent:" + (userId ?? "guest")) ?? "[]");
    if (Array.isArray(list))
      return list
        .filter(
          (item) =>
            Number.isSafeInteger(item?.id) &&
            item.id > 0 &&
            typeof item.title === "string" &&
            (item.section === undefined ||
              (typeof item.section === "string" && item.section.startsWith("section-"))),
        )
        .slice(0, 8);
  } catch {
    /* History is optional. */
  }
  return [];
}

export function rememberArticle(article: RecentArticle, userId?: number) {
  try {
    const others = recentArticles(userId).filter((item) => item.id !== article.id);
    localStorage.setItem(
      "devdraft:recent:" + (userId ?? "guest"),
      JSON.stringify([article, ...others].slice(0, 8)),
    );
  } catch {
    /* Storage restrictions must never interrupt reading. */
  }
}
