"use client";

import { useState, useDeferredValue, useMemo, type ReactNode } from "react";
import { LayoutGrid, List, Search } from "lucide-react";
import { filterArticles, initialFilters, type SearchItem } from "@/lib/utils/discovery";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export function Discovery({
  items,
  total,
  timeline = false,
}: {
  items: (SearchItem & { card: ReactNode })[];
  total: number;
  timeline?: boolean;
}) {
  const [filters, setFilters] = useState(initialFilters);
  const [grid, setGrid] = useState(!timeline);
  const deferred = useDeferredValue(filters);
  const visible = useMemo(() => filterArticles(items, deferred), [items, deferred]);
  const filtering =
    filters.author || filters.query || filters.duration || filters.order !== initialFilters.order;
  const authors = [...new Set(items.map((item) => item.author))].sort();
  const select = "min-w-0 rounded-lg border border-border bg-surface px-2 py-2.5 text-sm";
  const reset = () => setFilters(initialFilters);
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
        <label className="col-span-2 flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted focus-within:border-brand-500 sm:col-span-3">
          <Search size={17} />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            placeholder="Search title, author or content"
            aria-label="Search loaded articles"
            className="min-w-0 flex-1 text-foreground outline-none placeholder:text-muted"
          />
        </label>
        {!timeline && (
          <select
            aria-label="Filter by author"
            className={select + " lg:max-w-44"}
            value={filters.author}
            onChange={(e) => setFilters({ ...filters, author: e.target.value })}
          >
            <option value="">All authors</option>
            {authors.map((author) => (
              <option key={author}>{author}</option>
            ))}
          </select>
        )}
        <select
          aria-label="Reading time"
          className={select}
          value={filters.duration}
          onChange={(e) => setFilters({ ...filters, duration: e.target.value })}
        >
          <option value="">Any length</option>
          <option value="short">Under 5 min</option>
          <option value="medium">5–10 min</option>
          <option value="long">Over 10 min</option>
        </select>
        <select
          aria-label="Sort articles"
          className={select}
          value={filters.order}
          onChange={(e) => setFilters({ ...filters, order: e.target.value })}
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="shortest">Shortest</option>
          <option value="longest">Longest</option>
        </select>
        <div
          role="group"
          aria-label="Article layout"
          className="flex justify-self-end rounded-lg border border-border bg-surface p-1"
        >
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? "List view" : "Grid view"}
              aria-pressed={grid === (i === 0)}
              onClick={() => setGrid(i === 0)}
              className="rounded-md p-2 text-muted aria-pressed:bg-surface-hover aria-pressed:text-foreground"
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
      <div className="my-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p role="status">
          {visible.length} of {items.length} articles
          {total > items.length && " · Filtering this page only"}
        </p>
        {filtering && (
          <button className="text-brand-200" onClick={reset}>
            Reset filters
          </button>
        )}
      </div>
      {visible.length ? (
        (timeline && ["newest", "oldest"].includes(filters.order)
          ? Object.entries(Object.groupBy(visible, (item) => month.format(new Date(item.date))))
          : [["", visible] as const]
        ).map(([heading, entries]) => (
          <div key={heading} className="mb-10">
            {heading && <h2 className="mb-4 font-semibold tracking-tight">{heading}</h2>}
            <div
              className={
                grid
                  ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
                  : "article-list grid divide-y divide-border border-y border-border"
              }
            >
              {entries?.map((item) => (
                <div key={item.id} className="min-w-0">
                  {item.card}
                </div>
              ))}
            </div>
          </div>
        ))
      ) : (
        <EmptyState
          title="No matching articles"
          description="Try another search or reset the filters on this page."
          action={
            <Button variant="secondary" onClick={reset}>
              Show all on this page
            </Button>
          }
        />
      )}
    </>
  );
}
