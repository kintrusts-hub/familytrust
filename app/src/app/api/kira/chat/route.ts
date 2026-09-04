import { NextResponse } from "next/server";
import { getKiraReply, type KiraMessage } from "@/lib/kira";
import { createServiceRoleClient } from "@/lib/supabase/server";

// Public endpoint — no verifySession(). Kira's public-tier scope deliberately
// has no account access at all, so nothing here reads or writes anything
// scoped to a signed-in user (see lib/kira.ts's system prompt rules).
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 2000;

export async function POST(request: Request) {
  const body = (await request.json()) as {
    sessionId?: string;
    messages?: KiraMessage[];
  };
  const { sessionId, messages } = body;

  if (!sessionId || !Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "Missing sessionId or messages" }, { status: 400 });
  }
  if (messages.length > MAX_MESSAGES) {
    return NextResponse.json(
      { error: "This conversation has gotten long — please start a new chat." },
      { status: 400 }
    );
  }
  for (const m of messages) {
    if ((m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") {
      return NextResponse.json({ error: "Malformed message" }, { status: 400 });
    }
    if (m.content.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: "Message too long" }, { status: 400 });
    }
  }

  const reply = await getKiraReply(messages);

  // Logging only — never gates the reply. A dropped write here shouldn't
  // turn into a broken chat for the visitor waiting on Kira's answer, and
  // this table has no reader in the product, only ad-hoc review.
  const admin = createServiceRoleClient();
  const { error: logError } = await admin
    .from("kira_conversations")
    .upsert(
      { session_id: sessionId, messages: [...messages, { role: "assistant", content: reply }] },
      { onConflict: "session_id" }
    );
  if (logError) {
    console.error("kira_conversations upsert failed:", logError.message);
  }

  return NextResponse.json({ reply });
}
