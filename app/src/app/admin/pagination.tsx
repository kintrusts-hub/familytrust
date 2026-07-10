import Link from "next/link";

export const PAGE_SIZE = 25;

// Preserves every other query param (filters) while only changing `page` —
// shared by every paginated admin list (Plans, Customers, Orders) so
// clicking Next/Previous doesn't reset whatever filter was applied.
export function Pagination({
  basePath,
  searchParams,
  page,
  totalCount,
}: {
  basePath: string;
  searchParams: Record<string, string | undefined>;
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
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  }

  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <p className="text-gray-500">
        Page {page} of {totalPages} · {totalCount} total
      </p>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={hrefForPage(page - 1)} className="rounded border px-3 py-1 hover:bg-gray-50">
            ← Previous
          </Link>
        )}
        {page < totalPages && (
          <Link href={hrefForPage(page + 1)} className="rounded border px-3 py-1 hover:bg-gray-50">
            Next →
          </Link>
        )}
      </div>
    </div>
  );
}
