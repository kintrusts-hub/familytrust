import os

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import Response
from weasyprint import HTML

app = FastAPI()

API_KEY = os.environ.get("RENDER_SERVICE_API_KEY")


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/render")
async def render(request: Request, authorization: str | None = Header(default=None)):
    # Shared-secret auth — this endpoint does real compute work (PDF
    # rendering) and must not be left open to the public internet.
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")

    body = await request.json()
    html = body.get("html")
    if not html:
        raise HTTPException(status_code=400, detail="Missing 'html' field")

    # pdf_variant="pdf/ua-1" is WeasyPrint's tagged/accessible PDF output —
    # see TECHNICAL_SPEC.md §2 for why this matters (screen-reader support)
    # and the known caveat (PDF/UA output isn't guaranteed fully valid,
    # with open upstream issues around tagged tables specifically, which is
    # directly relevant to the Schedule A bequests table in our template).
    pdf_bytes = HTML(string=html).write_pdf(pdf_variant="pdf/ua-1")
    return Response(content=pdf_bytes, media_type="application/pdf")
