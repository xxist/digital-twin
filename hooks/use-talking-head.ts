"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import type { TalkingHead, AudioInput, SpeakOptions, SubtitleCallback } from "@met4citizen/talkinghead";

const AVATAR_MODEL_URL = "/models/avatar.glb";

const TALKING_HEAD_OPTIONS = {
  cameraView: "upper",
  cameraDistance: 0.5,
  cameraTarget: [0, 0.05, 0],
  cameraRotateEnable: false,
  cameraZoomEnable: false,
  cameraPanEnable: false,
  avatarMood: "neutral",
  avatarIdleEyeContact: 0.7,
  avatarIdleHeadMove: 0.7,
  avatarSpeakingEyeContact: 0.9,
  avatarSpeakingHeadMove: 0.8,
  avatarIdleBodyMove: 0.4,
  avatarSpeakingBodyMove: 0.6,
  lipsyncModules: ["en"],
  pcmSampleRate: 22050,
  modelFPS: 30,
  modelPixelRatio: 1,
};

interface UseTalkingHeadReturn {
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  speakAudio: (audio: AudioInput, opt?: SpeakOptions | null, onsubtitles?: SubtitleCallback | null) => void;
  stopSpeaking: () => void;
  setMood: (mood: string) => void;
  setMixerGain: (speech: number | null, background?: number | null, fadeSecs?: number) => void;
  lookAtCamera: (t?: number) => void;
}

export function useTalkingHead(
  containerRef: React.RefObject<HTMLDivElement | null>
): UseTalkingHeadReturn {
  const headRef = useRef<TalkingHead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || initRef.current) return;
    initRef.current = true;

    let cancelled = false;

    async function init(container: HTMLDivElement) {
      try {
        // Check WebGL support
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (!gl) {
          throw new Error("WebGL is not supported in this browser.");
        }

        // Dynamic import — TalkingHead must only load client-side
        const { TalkingHead: TalkingHeadClass } = await import(
          "@met4citizen/talkinghead"
        );

        if (cancelled) return;

        const head = new TalkingHeadClass(container, {
          ...TALKING_HEAD_OPTIONS,
          lipsyncModules: [], // Skip auto-load (dynamic import fails in bundler)
          pcmWorkletUrl: "/playback-worklet.js",
          // modelRoot: "armature", // Copresence uses lowercase; RPM uses "Armature"
        });

        // Directly import and inject lipsync module (bypasses broken dynamic import)
        const { LipsyncEn } = await import(
          "@met4citizen/talkinghead/modules/lipsync-en.mjs"
        );
        head.lipsync["en"] = new LipsyncEn();

        headRef.current = head;

        // Load the avatar model
        await head.showAvatar(
          {
            url: AVATAR_MODEL_URL,
            body: "M",
            lipsyncLang: "en",
            avatarMood: "neutral",
            avatarIdleEyeContact: 0.7,
          },
          (url: string, event?: { lengthComputable: boolean; loaded: number; total: number }) => {
            if (event?.lengthComputable) {
              const pct = Math.round((event.loaded / event.total) * 100);
              if (process.env.NODE_ENV === "development") console.log(`Loading avatar: ${pct}%`);
            }
          }
        );

        // Synthesize Oculus visemes from ARKit blendshapes for models that
        // only ship ARKit (e.g. Copresence). TalkingHead lip-sync looks for
        // morphTargets named viseme_XX — we build them from ARKit mouth shapes.
        const visemeFromARKit: Record<string, Record<string, number>> = {
          viseme_sil: { mouthClose: 0.1 },
          viseme_PP:  { mouthClose: 0.8, mouthPucker: 0.3 },
          viseme_FF:  { mouthClose: 0.3, mouthLowerDownLeft: 0.4, mouthLowerDownRight: 0.4, mouthFunnel: 0.2 },
          viseme_TH:  { jawOpen: 0.15, mouthUpperUpLeft: 0.3, mouthUpperUpRight: 0.3, mouthLowerDownLeft: 0.3, mouthLowerDownRight: 0.3 },
          viseme_DD:  { jawOpen: 0.2, mouthClose: 0.1, mouthUpperUpLeft: 0.1, mouthUpperUpRight: 0.1 },
          viseme_kk:  { jawOpen: 0.2, mouthClose: 0.3 },
          viseme_CH:  { mouthFunnel: 0.5, mouthPucker: 0.3, jawOpen: 0.1 },
          viseme_SS:  { mouthClose: 0.2, mouthStretchLeft: 0.4, mouthStretchRight: 0.4 },
          viseme_nn:  { jawOpen: 0.1, mouthClose: 0.3, mouthSmileLeft: 0.1, mouthSmileRight: 0.1 },
          viseme_RR:  { mouthFunnel: 0.5, mouthPucker: 0.2, jawOpen: 0.15 },
          viseme_aa:  { jawOpen: 0.6, mouthStretchLeft: 0.2, mouthStretchRight: 0.2 },
          viseme_E:   { jawOpen: 0.25, mouthSmileLeft: 0.4, mouthSmileRight: 0.4, mouthStretchLeft: 0.3, mouthStretchRight: 0.3 },
          viseme_I:   { jawOpen: 0.15, mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
          viseme_O:   { jawOpen: 0.45, mouthFunnel: 0.6, mouthPucker: 0.3 },
          viseme_U:   { mouthFunnel: 0.5, mouthPucker: 0.6, jawOpen: 0.1 },
        };

        // Only inject if the model is missing Oculus visemes
        const meshes = (head as unknown as { morphs: Array<{ morphTargetDictionary: Record<string, number> }> }).morphs;
        const hasOculusVisemes = meshes?.some(
          (m) => m.morphTargetDictionary?.["viseme_aa"] !== undefined
        );

        if (!hasOculusVisemes && meshes) {
          if (process.env.NODE_ENV === "development") console.log("Injecting Oculus visemes from ARKit blendshapes");
          for (const [name, mix] of Object.entries(visemeFromARKit)) {
            head.addMixedMorphTarget(meshes, name, mix);
          }
        }

        if (cancelled) {
          head.stop();
          return;
        }

        head.start();
        setIsReady(true);

        // WebGL context loss recovery
        const canvasEl = container.querySelector("canvas");
        if (canvasEl) {
          canvasEl.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            if (process.env.NODE_ENV === "development") console.warn("WebGL context lost — attempting recovery");
          });
          canvasEl.addEventListener("webglcontextrestored", async () => {
            if (process.env.NODE_ENV === "development") console.log("WebGL context restored — re-initializing avatar");
            try {
              setIsReady(false);
              setIsLoading(true);
              headRef.current?.stop();
              headRef.current = null;
              initRef.current = false;
              // Re-run init on next tick
              setTimeout(() => init(container), 100);
            } catch {
              setError("WebGL context lost — showing static fallback");
              setIsLoading(false);
            }
          });
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : "Failed to load avatar";
          if (process.env.NODE_ENV === "development") console.error("TalkingHead init error:", msg);
          setError(msg);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    init(el);

    return () => {
      cancelled = true;
      if (headRef.current) {
        try {
          headRef.current.stop();
        } catch {
          // ignore cleanup errors
        }
        headRef.current = null;
      }
      initRef.current = false;
    };
  }, [containerRef]);

  const speakAudio = useCallback(
    (audio: AudioInput, opt?: SpeakOptions | null, onsubtitles?: SubtitleCallback | null) => {
      headRef.current?.speakAudio(audio, opt ?? null, onsubtitles ?? null);
    },
    []
  );

  const stopSpeaking = useCallback(() => {
    headRef.current?.stopSpeaking();
  }, []);

  const setMood = useCallback((mood: string) => {
    headRef.current?.setMood(mood);
  }, []);

  const setMixerGain = useCallback(
    (speech: number | null, background?: number | null, fadeSecs?: number) => {
      headRef.current?.setMixerGain(speech, background ?? null, fadeSecs ?? 0);
    },
    []
  );

  const lookAtCamera = useCallback((t?: number) => {
    headRef.current?.lookAtCamera(t);
  }, []);

  return {
    isLoading,
    isReady,
    error,
    speakAudio,
    stopSpeaking,
    setMood,
    setMixerGain,
    lookAtCamera,
  };
}
