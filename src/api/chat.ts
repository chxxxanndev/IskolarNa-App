import { FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/api/client";
import { friendlyError, type ApiResult } from "@/api/errors";
import type { RiasecScore } from "@/data/riasec";

// The chatbot runs in the Supabase Edge Function `iskolar-chat` (supabase/functions/iskolar-chat).
// It reads courses, colleges, programs and scholarships from Supabase and asks Gemini to answer
// from that data only. The Gemini key lives on the server, never in the app.

export type ChatTurn = { role: "user" | "assistant"; text: string };

/** One tappable suggestion. Everything here comes from a database row, checked by the server. */
export type ChatRecommendation = {
  type: "course" | "college" | "scholarship";
  id: string;
  title: string;
  subtitle: string;
  /** Why it fits this student (one line). */
  reason: string;
  /** Courses only: 0-100, worked out from the student's RIASEC scores. */
  matchPercent: number | null;
};

export type ChatReply = {
  reply: string;
  recommendations: ChatRecommendation[];
  /** A new or updated RIASEC estimate from the conversation, or null. */
  riasec: RiasecScore[] | null;
  riasecConfidence: "low" | "medium" | "high" | null;
  /** Short answers the student can tap instead of typing. */
  quickReplies: string[];
};

/** Where tapping a recommendation goes. */
export const routeFor = (r: Pick<ChatRecommendation, "type" | "id">) =>
  `/${r.type}/${encodeURIComponent(r.id)}`;

/**
 * Sends the conversation to the chatbot. `riasec` is the student's in-chat estimate that has not been
 * saved yet (pass null otherwise; the server falls back to the saved Course Match result).
 */
export async function sendChat(
  messages: ChatTurn[],
  riasec: RiasecScore[] | null,
): Promise<ApiResult<ChatReply>> {
  const { data, error } = await supabase.functions.invoke("iskolar-chat", {
    body: { messages, riasec },
  });

  if (error) {
    // The function answers errors as { error: "message a student can read" }.
    if (error instanceof FunctionsHttpError) {
      try {
        const body = await error.context.json();
        if (typeof body?.error === "string") return { data: null, error: body.error };
      } catch {
        /* fall through to the generic message */
      }
    }
    return { data: null, error: friendlyError(error.message || "network") };
  }

  const reply = data as Partial<ChatReply> | null;
  if (!reply || typeof reply.reply !== "string") {
    return { data: null, error: "I couldn't read that answer. Please try again." };
  }
  return {
    data: {
      reply: reply.reply,
      recommendations: reply.recommendations ?? [],
      riasec: reply.riasec ?? null,
      riasecConfidence: reply.riasecConfidence ?? null,
      quickReplies: reply.quickReplies ?? [],
    },
    error: null,
  };
}
