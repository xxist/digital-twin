/**
 * ElevenLabs TTS — fallback server-side client.
 * Uses the /with-timestamps endpoint to get character-level timing.
 */

import type { TTSResult } from "./cartesia";

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/text-to-speech";

/**
 * Generate speech using ElevenLabs with character-level timestamps.
 * Derives word-level timestamps from character timing data.
 */
export async function generateSpeechElevenLabs(
  text: string,
  speed: number = 1
): Promise<TTSResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;

  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is not configured");
  if (!voiceId) throw new Error("ELEVENLABS_VOICE_ID is not configured");

  const url = `${ELEVENLABS_API_URL}/${voiceId}/with-timestamps?output_format=pcm_22050`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        speed: speed,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `ElevenLabs error ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const data = await response.json();

  // Decode base64 audio
  const audioBase64: string = data.audio_base64;
  const binaryString = atob(audioBase64);
  const audioBuffer = new ArrayBuffer(binaryString.length);
  const view = new Uint8Array(audioBuffer);
  for (let i = 0; i < binaryString.length; i++) {
    view[i] = binaryString.charCodeAt(i);
  }

  // Convert character-level timestamps to word-level
  const alignment = data.alignment || data.normalized_alignment;
  const { words, starts, ends } = deriveWordTimings(alignment);

  return { audioBuffer, words, starts, ends };
}

interface CharAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/**
 * Convert ElevenLabs character-level timestamps to word-level.
 * Groups consecutive non-space characters into words.
 */
function deriveWordTimings(alignment: CharAlignment): {
  words: string[];
  starts: number[];
  ends: number[];
} {
  if (
    !alignment?.characters ||
    alignment.characters.length === 0
  ) {
    return { words: [], starts: [], ends: [] };
  }

  const words: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];

  let currentWord = "";
  let wordStart = -1;
  let wordEnd = 0;

  for (let i = 0; i < alignment.characters.length; i++) {
    const char = alignment.characters[i];
    const charStart = alignment.character_start_times_seconds[i];
    const charEnd = alignment.character_end_times_seconds[i];

    if (char === " " || char === "\n" || char === "\t") {
      // End of word
      if (currentWord) {
        words.push(currentWord);
        starts.push(wordStart);
        ends.push(wordEnd);
        currentWord = "";
        wordStart = -1;
      }
    } else {
      if (wordStart === -1) {
        wordStart = charStart;
      }
      currentWord += char;
      wordEnd = charEnd;
    }
  }

  // Flush last word
  if (currentWord) {
    words.push(currentWord);
    starts.push(wordStart);
    ends.push(wordEnd);
  }

  return { words, starts, ends };
}
