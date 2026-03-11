/**
 * Cartesia Sonic TTS — server-side client.
 * Uses the HTTP bytes endpoint for simplicity in the API route.
 * WebSocket is more suited for client-side streaming (future optimization).
 */

const CARTESIA_API_URL = "https://api.cartesia.ai/tts/bytes";
const CARTESIA_VERSION = "2025-04-16";
const CARTESIA_WS_URL = "wss://api.cartesia.ai/tts/websocket";

export interface TTSResult {
  /** Raw audio bytes (WAV) */
  audioBuffer: ArrayBuffer;
  /** Words in the spoken text */
  words: string[];
  /** Start time of each word in seconds */
  starts: number[];
  /** End time of each word in seconds */
  ends: number[];
}

/**
 * Generate speech using Cartesia WebSocket API with word timestamps.
 * Returns audio + word-level timing data for lip-sync.
 */
export async function generateSpeechCartesia(
  text: string,
  speed: number = 1
): Promise<TTSResult> {
  const apiKey = process.env.CARTESIA_API_KEY;
  const voiceId = process.env.CARTESIA_VOICE_ID;

  if (!apiKey) throw new Error("CARTESIA_API_KEY is not configured");
  if (!voiceId) throw new Error("CARTESIA_VOICE_ID is not configured");

  // Use WebSocket for word timestamps (HTTP endpoint doesn't support them)
  return new Promise<TTSResult>((resolve, reject) => {
    const wsUrl = `${CARTESIA_WS_URL}?api_key=${apiKey}&cartesia_version=${CARTESIA_VERSION}`;
    const ws = new WebSocket(wsUrl);
    const audioChunks: string[] = [];
    let words: string[] = [];
    let starts: number[] = [];
    let ends: number[] = [];
    let resolved = false;

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        ws.close();
        reject(new Error("Cartesia TTS timed out after 15 seconds"));
      }
    }, 15_000);

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          model_id: "sonic-2",
          transcript: text,
          voice: { mode: "id", id: voiceId },
          output_format: {
            container: "raw",
            encoding: "pcm_s16le",
            sample_rate: 22050,
          },
          language: "en",
          context_id: `tts_${Date.now()}`,
          add_timestamps: true,
          ...(speed !== 1 && { speed: speed > 1 ? "fast" : "slow" }),
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(
          typeof event.data === "string" ? event.data : ""
        );

        // Audio chunk
        if (msg.type === "chunk" && msg.data) {
          audioChunks.push(msg.data);
        }

        // Word timestamps — arrive incrementally, one word per message
        if (msg.type === "timestamps" && msg.word_timestamps) {
          const wt = msg.word_timestamps;
          if (wt.words) words.push(...wt.words);
          if (wt.start) starts.push(...wt.start);
          if (wt.end) ends.push(...wt.end);
        }

        // Done
        if (msg.done === true || msg.type === "done") {
          clearTimeout(timeout);
          resolved = true;
          ws.close();

          // Combine audio chunks from base64
          const combined = combineBase64Chunks(audioChunks);
          resolve({ audioBuffer: combined, words, starts, ends });
        }

        // Error
        if (msg.type === "error" || msg.error) {
          clearTimeout(timeout);
          resolved = true;
          ws.close();
          reject(
            new Error(msg.error || msg.message || "Cartesia TTS error")
          );
        }
      } catch {
        // Non-JSON message, ignore
      }
    };

    ws.onerror = (event) => {
      if (!resolved) {
        clearTimeout(timeout);
        resolved = true;
        reject(new Error("Cartesia WebSocket connection error"));
      }
    };

    ws.onclose = () => {
      if (!resolved) {
        clearTimeout(timeout);
        resolved = true;
        // If we have audio chunks, resolve with what we have
        if (audioChunks.length > 0) {
          const combined = combineBase64Chunks(audioChunks);
          resolve({ audioBuffer: combined, words, starts, ends });
        } else {
          reject(new Error("Cartesia WebSocket closed without response"));
        }
      }
    };
  });
}

/**
 * Fallback: Use Cartesia HTTP endpoint (no timestamps).
 * Returns audio only — caller must handle missing timestamps.
 */
export async function generateSpeechCartesiaHTTP(
  text: string,
  speed: number = 1
): Promise<TTSResult> {
  const apiKey = process.env.CARTESIA_API_KEY;
  const voiceId = process.env.CARTESIA_VOICE_ID;

  if (!apiKey) throw new Error("CARTESIA_API_KEY is not configured");
  if (!voiceId) throw new Error("CARTESIA_VOICE_ID is not configured");

  const response = await fetch(CARTESIA_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Cartesia-Version": CARTESIA_VERSION,
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model_id: "sonic-2",
      transcript: text,
      voice: { mode: "id", id: voiceId },
      output_format: {
        container: "wav",
        encoding: "pcm_s16le",
        sample_rate: 22050,
      },
      language: "en",
      ...(speed !== 1 && { speed: speed > 1 ? "fast" : "slow" }),
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Cartesia HTTP error ${response.status}: ${errText.slice(0, 200)}`
    );
  }

  const audioBuffer = await response.arrayBuffer();

  // No timestamps from HTTP endpoint — estimate from text
  const estimated = estimateWordTimings(text, audioBuffer.byteLength);

  return {
    audioBuffer,
    words: estimated.words,
    starts: estimated.starts,
    ends: estimated.ends,
  };
}

/** Combine base64-encoded audio chunks into a single ArrayBuffer */
function combineBase64Chunks(chunks: string[]): ArrayBuffer {
  const binaryStrings = chunks.map((chunk) => atob(chunk));
  const totalLength = binaryStrings.reduce((sum, s) => sum + s.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const str of binaryStrings) {
    for (let i = 0; i < str.length; i++) {
      result[offset++] = str.charCodeAt(i);
    }
  }
  return result.buffer;
}

/** Simple word timing estimation when real timestamps are unavailable */
function estimateWordTimings(
  text: string,
  audioBytes: number
): { words: string[]; starts: number[]; ends: number[] } {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return { words: [], starts: [], ends: [] };

  // Estimate total duration from audio size (22050 Hz, 16-bit PCM, mono)
  const bytesPerSecond = 22050 * 2; // 16-bit = 2 bytes per sample
  const totalDuration = audioBytes / bytesPerSecond;

  const totalChars = words.reduce((sum, w) => sum + w.length, 0);
  const starts: number[] = [];
  const ends: number[] = [];
  let currentTime = 0;

  for (const word of words) {
    const wordDuration = (word.length / totalChars) * totalDuration;
    starts.push(currentTime);
    ends.push(currentTime + wordDuration);
    currentTime += wordDuration;
  }

  return { words, starts, ends };
}
