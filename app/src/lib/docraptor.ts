import "server-only";

// TECHNICAL_SPEC.md §2 render layer. `tag` and `prince_options.pdf_profile`
// are DocRaptor/Prince's documented mechanism for tagged/PDF-UA output as of
// this writing — verify against current DocRaptor docs if this starts
// failing, since third-party API surfaces change (see prototype/README.md).
export async function renderPdf(html: string, { test = true }: { test?: boolean } = {}) {
  const apiKey = process.env.DOCRAPTOR_API_KEY;
  if (!apiKey) {
    throw new Error("DOCRAPTOR_API_KEY is not set — see .env.example");
  }

  const response = await fetch("https://docraptor.com/docs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_credentials: apiKey,
      doc: {
        document_type: "pdf",
        document_content: html,
        test,
        tag: true,
        prince_options: { pdf_profile: "PDF/UA-1" },
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`DocRaptor request failed: ${response.status} ${response.statusText} — ${body}`);
  }

  return Buffer.from(await response.arrayBuffer());
}
