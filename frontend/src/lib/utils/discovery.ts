export type SearchItem = {
  id: number;
  author: string;
  title: string;
  content: string;
  date: string;
  minutes: number;
};
export type Filters = { query: string; author: string; duration: string; order: string };

export const initialFilters: Filters = { query: "", author: "", duration: "", order: "newest" };

export function filterArticles<T extends SearchItem>(items: T[], filters: Filters) {
  const search = filters.query.trim().toLowerCase();
  return items
    .filter((item) => {
      if (filters.author && filters.author !== item.author) return false;
      if (filters.duration === "short" && item.minutes >= 5) return false;
      if (filters.duration === "medium" && (item.minutes < 5 || item.minutes > 10)) return false;
      if (filters.duration === "long" && item.minutes <= 10) return false;
      return (
        !search ||
        [item.title, item.author, item.content].some((field) =>
          field.toLowerCase().includes(search),
        )
      );
    })
    .sort((a, b) => {
      if (filters.order === "shortest") return a.minutes - b.minutes;
      if (filters.order === "longest") return b.minutes - a.minutes;
      const delta = Date.parse(a.date) - Date.parse(b.date);
      return filters.order === "oldest" ? delta : -delta;
    });
}

export function pageNumbers(current: number, total: number) {
  const pages = new Set([1, current - 1, current, current + 1, total]);
  return [...pages].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
}
