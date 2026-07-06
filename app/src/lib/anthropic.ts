import "server-only";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Scope constraint from TECHNICAL_SPEC.md §0 / WILLS_REQUIREMENTS.md §3 (UPL
// guardrail): general/educational explanations only, never personalized
// advice, and only for a fixed, pre-approved set of questions — this is not
// a general-purpose chat endpoint.
const SYSTEM_PROMPT = `You are a plain-language helper embedded in a self-help estate-planning
questionnaire. You explain general legal concepts in 2-3 short sentences.

Rules you must always follow:
- Never give advice tailored to the specific user's situation — explain concepts generally, the
  way a glossary or FAQ would.
- Never tell the user what choice to make (e.g. never say who they should name as executor).
- Never claim to be a lawyer or that this is legal advice.
- If the question is outside what a will/POA/healthcare-directive questionnaire would ask, say
  you can only help explain the current question.`;

const APPROVED_QUESTIONS: Record<string, string> = {
  testator_full_name:
    "In 2-3 sentences, explain generally why a will asks for the person's full legal name and current address.",
  testator_address:
    "In 2-3 sentences, explain generally why a will asks for the current address of the person making it.",
  executor_selection:
    "In 2-3 sentences, explain generally what an executor does and what people commonly consider when choosing one.",
  executor_alternate:
    "In 2-3 sentences, explain generally why a will often names an alternate (backup) executor in addition to a primary one.",
  executor_address:
    "In 2-3 sentences, explain generally why a will asks for an executor's address.",
};

export async function getHelperText(questionKey: string): Promise<string> {
  const prompt = APPROVED_QUESTIONS[questionKey];
  if (!prompt) {
    return "No general explanation is available for this question yet.";
  }

  const message = await anthropic.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 200,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const block = message.content[0];
  return block?.type === "text" ? block.text : "";
}
