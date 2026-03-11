"use client";

import { useCallback, useRef } from "react";

const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "sr",
  "jr",
  "st",
  "ave",
  "blvd",
  "dept",
  "est",
  "fig",
  "govt",
  "inc",
  "ltd",
  "vs",
  "etc",
  "e.g",
  "i.e",
]);

function isAbbreviation(text: string): boolean {
  // Check if the period belongs to an abbreviation
  const words = text.trimEnd().split(/\s+/);
  const lastWord = words[words.length - 1]?.toLowerCase().replace(/\.$/, "");
  return ABBREVIATIONS.has(lastWord ?? "");
}

function isEllipsis(text: string, pos: number): boolean {
  // Check if this period is part of an ellipsis (...)
  return text[pos - 1] === "." || text[pos + 1] === ".";
}

function isUrl(text: string, pos: number): boolean {
  // Check if period is part of a URL-like pattern
  const before = text.slice(Math.max(0, pos - 20), pos + 1);
  return /\w\.\w/.test(before.slice(-3));
}

export function useSentenceBuffer(onSentence: (sentence: string) => void) {
  const bufferRef = useRef("");

  const addChunk = useCallback(
    (chunk: string) => {
      bufferRef.current += chunk;
      const buffer = bufferRef.current;

      // Look for sentence boundaries
      let lastSplit = 0;
      for (let i = 0; i < buffer.length; i++) {
        const char = buffer[i];
        const nextChar = buffer[i + 1];

        if (
          (char === "." || char === "?" || char === "!") &&
          (nextChar === " " || nextChar === "\n" || nextChar === undefined)
        ) {
          // Skip abbreviations, ellipsis, and URLs
          if (char === ".") {
            const textSoFar = buffer.slice(lastSplit, i + 1);
            if (
              isAbbreviation(textSoFar) ||
              isEllipsis(buffer, i) ||
              isUrl(buffer, i)
            ) {
              continue;
            }
          }

          // Only emit if next char confirms it's a boundary
          if (nextChar === " " || nextChar === "\n") {
            const sentence = buffer.slice(lastSplit, i + 1).trim();
            if (sentence) {
              onSentence(sentence);
            }
            lastSplit = i + 1;
          }
        }
      }

      // Keep unprocessed text in buffer
      if (lastSplit > 0) {
        bufferRef.current = buffer.slice(lastSplit);
      }
    },
    [onSentence]
  );

  const flush = useCallback(() => {
    const remaining = bufferRef.current.trim();
    if (remaining) {
      onSentence(remaining);
    }
    bufferRef.current = "";
  }, [onSentence]);

  const reset = useCallback(() => {
    bufferRef.current = "";
  }, []);

  return { addChunk, flush, reset };
}
