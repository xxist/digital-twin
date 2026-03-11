import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { SYSTEM_PROMPT } from "@/lib/knowledge/persona";
import { checkRateLimit } from "@/lib/rate-limit";
import { CONFIG } from "@/lib/constants";
import { getPersona } from "@/lib/personas";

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
  const { allowed } = checkRateLimit(`chat:${ip}`, CONFIG.RATE_LIMIT_CHAT);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429 }
    );
  }

  // Parse and validate input
  let body: { messages?: Array<{ role: string; content: string }>; persona?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { messages } = body;
  const persona = getPersona(body.persona);
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: "Messages array is required and must not be empty." },
      { status: 400 }
    );
  }

  const lastMessage = messages[messages.length - 1];
  if (
    !lastMessage?.content ||
    lastMessage.content.length > CONFIG.MAX_MESSAGE_LENGTH
  ) {
    return NextResponse.json(
      {
        error: `Message must be between 1 and ${CONFIG.MAX_MESSAGE_LENGTH} characters.`,
      },
      { status: 400 }
    );
  }

  // Trim to last N messages
  const trimmedMessages = messages.slice(-CONFIG.MAX_CHAT_HISTORY);

  // Create AbortController tied to request signal
  const abortController = new AbortController();
  req.signal.addEventListener("abort", () => abortController.abort());

  try {
    const systemPrompt = persona.promptModifier
      ? `${SYSTEM_PROMPT}\n\n## Persona Modifier\n${persona.promptModifier}`
      : SYSTEM_PROMPT;

    const stream = await getLLM().chat.completions.create(
      {
        model: LLM_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          ...trimmedMessages.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })),
        ],
        stream: true,
        temperature: persona.temperature,
        max_tokens: 500,
      },
      { signal: abortController.signal }
    );

    // Return SSE ReadableStream
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
              );
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          if ((err as Error).name !== "AbortError") {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ error: "Stream interrupted" })}\n\n`
              )
            );
          }
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json(
      { error: "Failed to generate response. Please try again." },
      { status: 500 }
    );
  }
}
