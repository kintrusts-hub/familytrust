import Link from "next/link";

export const PAGE_SIZE = 20;

// Port of ../app/src/app/admin/pagination.tsx's Pagination, generalized with
// a paramName prop — admin's version hardcodes "page" since each admin list
// page only has one table; here up to two independently-paginated tables
// can share one page (e.g. purchases_page / invites_page), so each instance
// needs its own query param.
export function Pagination({
  basePath,
  searchParams,
  paramName,
  page,
  totalCount,
}: {
  basePath: string;
  searchParams: Record<string, string | undefined>;
  paramName: string;
  page: number;
  totalCount: number;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (totalPages <= 1) return null;

  function hrefForPage(p: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value) params.set(key, value);
    }
    params.set(paramName, String(p));
    return `${basePath}?${params.toString()}`;
  }

  return (
    <div className="mt-2 flex items-center justify-between text-sm">
      <p className="text-muted">
        Page {page} of {totalPages} · {totalCount} total
      </p>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={hrefForPage(page - 1)} className="btn-secondary px-3 py-1 text-xs">
            ← Previous
          </Link>
        )}
        {page < totalPages && (
          <Link href={hrefForPage(page + 1)} className="btn-secondary px-3 py-1 text-xs">
            Next →
          </Link>
        )}
      </div>
    </div>
  );
}
