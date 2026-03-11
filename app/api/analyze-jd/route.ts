import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import {
  SYSTEM_PROMPT,
  JD_ANALYSIS_PROMPT,
} from "@/lib/knowledge/persona";
import { checkRateLimit } from "@/lib/rate-limit";
import { CONFIG } from "@/lib/constants";
import { createServerClient } from "@/lib/supabase";

const LLM_BASE_URL = process.env.LLM_BASE_URL || "https://openrouter.ai/api/v1";
const LLM_MODEL = process.env.LLM_MODEL || "anthropic/claude-opus-4";

function getLLM() {
  return new OpenAI({
    apiKey: process.env.LLM_API_KEY,
    baseURL: LLM_BASE_URL,
  });
}

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  // Rate limiting
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(`jd:${ip}`, CONFIG.RATE_LIMIT_JD);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment before analyzing another job description." },
      { status: 429 }
    );
  }

  // Parse and validate input
  let body: { jobDescription?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { jobDescription } = body;
  if (!jobDescription || typeof jobDescription !== "string" || jobDescription.trim().length === 0) {
    return NextResponse.json(
      { error: "Job description is required." },
      { status: 400 }
    );
  }

  if (jobDescription.length > CONFIG.MAX_JD_LENGTH) {
    return NextResponse.json(
      { error: `Job description must be ${CONFIG.MAX_JD_LENGTH.toLocaleString()} characters or less.` },
      { status: 400 }
    );
  }

  try {
    const response = await getLLM().chat.completions.create({
      model: LLM_MODEL,
      messages: [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\n---\n\n${JD_ANALYSIS_PROMPT}`,
        },
        {
          role: "user",
          content: `Please analyze the following job description for fit. Respond ONLY with the JSON object, no markdown fencing or extra text.\n\n${jobDescription.trim()}`,
        },
      ],
      temperature: 0.4,
      max_tokens: 3000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from LLM");
    }

    // Extract JSON from response — handle markdown fencing or extra text
    let jsonStr = content.trim();
    const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) {
      jsonStr = fenceMatch[1].trim();
    } else {
      // Try to find first { ... last }
      const start = jsonStr.indexOf("{");
      const end = jsonStr.lastIndexOf("}");
      if (start !== -1 && end !== -1) {
        jsonStr = jsonStr.slice(start, end + 1);
      }
    }

    const analysis = JSON.parse(jsonStr);

    // Validate required fields exist
    if (typeof analysis.fitScore !== "number" || !analysis.summary) {
      throw new Error("Invalid analysis format");
    }

    // Clamp fitScore to 0-100
    analysis.fitScore = Math.max(0, Math.min(100, Math.round(analysis.fitScore)));

    // Persist JD analysis (fire-and-forget)
    const supabase = createServerClient();
    if (supabase) {
      void (async () => {
        try {
          await supabase.from("jd_analyses").insert({
            job_description: jobDescription.trim().slice(0, 5000),
            fit_score: analysis.fitScore,
            role_title: analysis.roleTitle || null,
            company: analysis.company || null,
          });
        } catch (err) {
          console.error("JD persist error:", err);
        }
      })();
    }

    return NextResponse.json(analysis);
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error("JD Analysis error:", errMsg, err);

    // Surface more useful error to client in dev
    const clientMsg = errMsg.includes("JSON")
      ? "The AI response couldn\u2019t be parsed. Please try again."
      : errMsg.includes("rate") || errMsg.includes("429")
        ? "Rate limited by the AI provider. Please wait a moment and try again."
        : errMsg.includes("timeout") || errMsg.includes("ETIMEDOUT")
          ? "The analysis timed out. Try a shorter job description."
          : "Failed to analyze job description. Please try again.";

    return NextResponse.json(
      { error: clientMsg },
      { status: 500 }
    );
  }
}
