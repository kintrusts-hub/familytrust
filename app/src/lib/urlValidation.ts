import "server-only";

// Confirms a URL actually resolves before it's saved as a reference link —
// catches a broken/mistyped link (or a hallucinated one, from an AI-drafted
// research note or citation) so a reviewer isn't shown a link that 404s.
// Tries HEAD first since it's cheap; some sites (including several state
// legislature sites, confirmed by testing against ilga.gov) reject HEAD with
// 405 or block requests without a browser-like User-Agent with 403, so this
// sends one and falls back to GET without reading the body.
export async function validateSourceUrl(url: string): Promise<{ ok: boolean; detail?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, detail: "not a valid URL" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, detail: "must be an http(s) link" };
  }

  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  };

  for (const method of ["HEAD", "GET"] as const) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(parsed, { method, headers, signal: controller.signal, redirect: "follow" });
      clearTimeout(timeout);
      if (res.ok) return { ok: true };
      if ((res.status === 405 || res.status === 403) && method === "HEAD") continue;
      return { ok: false, detail: `returned ${res.status}` };
    } catch {
      clearTimeout(timeout);
      if (method === "HEAD") continue;
      return { ok: false, detail: "could not be reached" };
    }
  }
  return { ok: false, detail: "could not be reached" };
}
