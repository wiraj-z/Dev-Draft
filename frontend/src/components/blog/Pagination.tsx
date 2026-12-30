import Link from "next/link";
import { Fragment } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageNumbers } from "@/lib/utils/discovery";

type PaginationProps = {
  skip: number;
  limit: number;
  total: number;
  hasMore: boolean;
  basePath?: string;
};

export function Pagination({ skip, limit, total, hasMore, basePath = "/blog" }: PaginationProps) {
  const page = Math.floor(skip / limit) + 1;
  const count = Math.ceil(total / limit);
  if (count <= 1) return null;
  const pages = pageNumbers(page, count);
  const href = (n: number) => `${basePath}?skip=${(n - 1) * limit}&limit=${limit}`;
  const style =
    "inline-flex min-w-7 h-9 px-1 sm:min-w-9 items-center justify-center rounded-lg text-sm text-muted hover:bg-surface-hover hover:text-foreground aria-[current]:bg-foreground aria-[current]:text-background";
  return (
    <nav
      aria-label="Article pages"
      className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
    >
      <span className="text-sm text-muted">
        Page {page} of {count} · {total} articles
      </span>
      <div className="flex flex-wrap items-center gap-1">
        {page > 1 && (
          <Link href={href(page - 1)} className={style} aria-label="Previous page">
            <ChevronLeft size={17} />
          </Link>
        )}
        {pages.map((n, i) => (
          <Fragment key={n}>
            {n - pages[i - 1] > 1 && (
              <span aria-hidden className="text-muted">
                …
              </span>
            )}
            <Link
              href={href(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? "page" : undefined}
              className={style}
            >
              {n}
            </Link>
          </Fragment>
        ))}
        {hasMore && (
          <Link href={href(page + 1)} className={style} aria-label="Next page">
            <ChevronRight size={17} />
          </Link>
        )}
      </div>
    </nav>
  );
}
