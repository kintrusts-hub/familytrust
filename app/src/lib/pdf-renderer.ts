import "server-only";

// TECHNICAL_SPEC.md §2 render layer. Calls the WeasyPrint container in
// ../../render-service (kintrusts-render-service), which runs on its own
// host since WeasyPrint's system dependencies (Pango, Cairo, GDK-PixBuf)
// don't fit into a Node.js Vercel function. Verified locally via Docker:
// pdf_variant="pdf/ua-1" produces a real tagged PDF (/MarkInfo /Marked
// true, /StructTreeRoot with H1/H2/P/Table/THead/TBody/TR matching the
// source HTML) — see render-service/README.md for the verification steps.
export async function renderPdf(html: string) {
  const serviceUrl = process.env.RENDER_SERVICE_URL;
  if (!serviceUrl) {
    throw new Error("RENDER_SERVICE_URL is not set — see .env.example");
  }

  const apiKey = process.env.RENDER_SERVICE_API_KEY;

  const response = await fetch(`${serviceUrl}/render`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ html }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Render service request failed: ${response.status} ${response.statusText} — ${body}`);
  }

  return Buffer.from(await response.arrayBuffer());
}
