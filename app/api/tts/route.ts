import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { CONFIG } from "@/lib/constants";
import { generateSpeechCartesia, generateSpeechCartesiaHTTP } from "@/lib/tts/cartesia";
import { generateSpeechElevenLabs } from "@/lib/tts/elevenlabs";

const MAX_TEXT_LENGTH = 500;

export async function POST(req: NextRequest) {
  // Rate limit
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const { allowed } = checkRateLimit(`tts:${ip}`, CONFIG.RATE_LIMIT_TTS);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many TTS requests. Please wait a moment." },
      { status: 429 }
    );
  }

  // Parse body
  let text: string;
  let speed: number = 1;
  try {
    const body = await req.json();
    text = body.text;
    if (body.speed && typeof body.speed === "number" && body.speed > 0 && body.speed <= 2) {
      speed = body.speed;
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  // Validate
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json(
      { error: "Text is required." },
      { status: 400 }
    );
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Text must be ${MAX_TEXT_LENGTH} characters or less.` },
      { status: 400 }
    );
  }

  try {
    const provider = CONFIG.TTS_PROVIDER;
    let result;

    if (provider === "elevenlabs") {
      result = await generateSpeechElevenLabs(text.trim(), speed);
    } else {
      // Cartesia (default) — try WebSocket first, fall back to HTTP
      try {
        result = await generateSpeechCartesia(text.trim(), speed);
      } catch (wsError) {
        console.warn(
          "Cartesia WebSocket failed, falling back to HTTP:",
          (wsError as Error).message
        );
        result = await generateSpeechCartesiaHTTP(text.trim(), speed);
      }
    }

    // Convert audio ArrayBuffer to base64
    const audioBase64 = arrayBufferToBase64(result.audioBuffer);

    return NextResponse.json({
      audio: audioBase64,
      words: result.words,
      starts: result.starts,
      ends: result.ends,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TTS generation failed";
    console.error("TTS error:", message);

    // If it's a config error (no API key), return 503
    if (message.includes("not configured")) {
      return NextResponse.json(
        { error: "TTS service is not configured." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Failed to generate speech." },
      { status: 500 }
    );
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
