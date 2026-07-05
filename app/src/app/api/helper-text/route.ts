import { NextResponse } from "next/server";
import { verifySession } from "@/lib/dal";
import { getHelperText } from "@/lib/anthropic";

export async function GET(request: Request) {
  await verifySession(); // helper text is only served to signed-in users mid-questionnaire

  const questionKey = new URL(request.url).searchParams.get("q");
  if (!questionKey) {
    return NextResponse.json({ error: "Missing q" }, { status: 400 });
  }

  const text = await getHelperText(questionKey);
  return NextResponse.json({ text });
}
