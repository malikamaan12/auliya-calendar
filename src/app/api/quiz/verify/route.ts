import { NextResponse } from "next/server";
import { z } from "zod";
import { QUIZ_BANK, TIER_REWARDS } from "@/data/quiz";
import { checkRateLimit, toErrorResponse } from "@/lib/backend-server";

const VerifySchema = z.object({
  questionId: z.string().min(1).max(64),
  selectedIdx: z.number().int().min(0).max(3).optional(),
  selectedOptionText: z.string().min(1).max(300).optional(),
});

export async function POST(req: Request) {
  try {
    checkRateLimit(req, "quiz_verify", 120, 60_000);
    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid quiz payload" }, { status: 400 });
    }
    const q = QUIZ_BANK.find((item) => item.id === parsed.data.questionId);
    if (!q) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    // Verify by canonical option text when provided (immune to client-side shuffling),
    // falling back to unshuffled index only when text is omitted.
    const canonicalAnswer = q.options[q.correctIdx];
    const correct = parsed.data.selectedOptionText
      ? parsed.data.selectedOptionText.trim() === canonicalAnswer.trim()
      : parsed.data.selectedIdx === q.correctIdx;

    // Derive tier strictly from the server-side question definition, never client input
    const canonicalTierIdx = Math.max(0, Math.min(TIER_REWARDS.length - 1, q.tier - 1));
    return NextResponse.json({
      correct,
      correctIdx: q.correctIdx,
      correctAnswerText: canonicalAnswer,
      xpAwarded: correct ? TIER_REWARDS[canonicalTierIdx] : 0,
      proofExplanation: q.proofExplanation,
      proofLink: q.proofLink,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
