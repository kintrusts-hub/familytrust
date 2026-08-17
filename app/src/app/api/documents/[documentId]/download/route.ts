import { NextResponse } from "next/server";
import { verifySession } from "@/lib/dal";

type DocumentVersionRow = { pdf_storage_key: string | null; version_number: number };

// Signed URLs expire 10 minutes after being minted (see the storage
// bucket's private-access model) — a link embedded directly in a
// server-rendered dashboard page goes stale if that page sits open longer
// than that, and fails with a raw JSON error from Supabase's API rather
// than anything the app controls. Routing downloads through this endpoint
// instead means the *visible* link (what's in the dashboard's href, what
// gets bookmarked or left open in a tab) never itself expires: it's always
// this same stable URL, which mints a fresh signed URL and redirects on
// every click, no matter how long ago the dashboard was rendered.
export async function GET(_request: Request, { params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const { supabase } = await verifySession();

  // RLS ("owner manages documents on own plans" / "owner views versions of
  // own documents", 0001_init.sql) already scopes both of these to the
  // signed-in user's own documents — no separate ownership check needed.
  const { data: document } = await supabase
    .from("documents")
    .select("status, document_versions(pdf_storage_key, version_number)")
    .eq("id", documentId)
    .maybeSingle();

  if (!document || document.status !== "ready") {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const versions = (document.document_versions ?? []) as unknown as DocumentVersionRow[];
  const latest = versions.reduce<DocumentVersionRow | null>(
    (best, v) => (!best || v.version_number > best.version_number ? v : best),
    null
  );
  if (!latest?.pdf_storage_key) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // A short TTL is fine (unlike the old page-embedded link) — this one is
  // only ever used for the immediate redirect that follows, never sitting
  // around in a rendered page waiting to go stale.
  const { data: signed, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(latest.pdf_storage_key, 60);
  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not generate download link" }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
