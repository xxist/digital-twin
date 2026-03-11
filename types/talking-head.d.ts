declare module "@met4citizen/talkinghead/modules/lipsync-en.mjs" {
  export class LipsyncEn {
    constructor();
  }
}

declare module "@met4citizen/talkinghead" {
  export interface TalkingHeadOptions {
    ttsEndpoint?: string;
    ttsApikey?: string;
    ttsTrimStart?: number;
    ttsTrimEnd?: number;
    ttsLang?: string;
    ttsVoice?: string;
    ttsRate?: number;
    ttsPitch?: number;
    ttsVolume?: number;
    mixerGainSpeech?: number | null;
    mixerGainBackground?: number | null;
    lipsyncLang?: string;
    lipsyncModules?: string[];
    pcmSampleRate?: number;
    pcmWorkletUrl?: string;
    modelRoot?: string;
    modelPixelRatio?: number;
    modelFPS?: number;
    modelMovementFactor?: number;
    cameraView?: string;
    cameraDistance?: number;
    cameraX?: number;
    cameraY?: number;
    cameraRotateX?: number;
    cameraRotateY?: number;
    cameraRotateEnable?: boolean;
    cameraPanEnable?: boolean;
    cameraZoomEnable?: boolean;
    lightAmbientColor?: number;
    lightAmbientIntensity?: number;
    lightDirectColor?: number;
    lightDirectIntensity?: number;
    lightDirectPhi?: number;
    lightDirectTheta?: number;
    lightSpotIntensity?: number;
    lightSpotColor?: number;
    lightSpotPhi?: number;
    lightSpotTheta?: number;
    lightSpotDispersion?: number;
    avatarMood?: string;
    avatarMute?: boolean;
    avatarIdleEyeContact?: number;
    avatarIdleHeadMove?: number;
    avatarSpeakingEyeContact?: number;
    avatarSpeakingHeadMove?: number;
    avatarIgnoreCamera?: boolean;
    avatarOnly?: boolean;
    avatarOnlyScene?: unknown;
    avatarOnlyCamera?: unknown;
    statsNode?: HTMLElement | null;
    statsStyle?: string | null;
    update?: ((delta: number) => void) | null;
    dracoEnabled?: boolean;
    dracoDecoderPath?: string;
  }

  export interface AvatarOptions {
    url: string;
    body?: "M" | "F";
    lipsyncLang?: string;
    ttsLang?: string;
    ttsVoice?: string;
    ttsRate?: number;
    ttsPitch?: number;
    ttsVolume?: number;
    avatarMood?: string;
    avatarMute?: boolean;
    avatarIdleEyeContact?: number;
    avatarIdleHeadMove?: number;
    avatarSpeakingEyeContact?: number;
    avatarSpeakingHeadMove?: number;
    modelDynamicBones?: unknown[];
  }

  export interface AudioInput {
    audio: ArrayBuffer | ArrayBuffer[];
    words?: string[];
    wtimes?: number[];
    wdurations?: number[];
    visemes?: string[];
    vtimes?: number[];
    vdurations?: number[];
    markers?: string[];
    mtimes?: number[];
  }

  export interface SpeakOptions {
    lipsyncLang?: string;
    mood?: string;
  }

  export type SubtitleCallback = (node: HTMLElement) => void;
  export type ProgressCallback = (url: string, event: { lengthComputable: boolean; loaded: number; total: number }) => void;

  export class TalkingHead {
    constructor(container: HTMLElement, options?: TalkingHeadOptions);

    showAvatar(avatar: AvatarOptions, onprogress?: ProgressCallback | null): Promise<void>;

    speakAudio(audio: AudioInput, opt?: SpeakOptions | null, onsubtitles?: SubtitleCallback | null): void;

    speakText(text: string, opt?: SpeakOptions | null, onsubtitles?: SubtitleCallback | null): void;

    stopSpeaking(): void;

    setMood(mood: string): void;

    getMood(): string;

    start(): void;

    stop(): void;

    getAudioContext(): AudioContext | null;

    lookAt(x: number | null, y: number | null, t?: number): void;

    lookAtCamera(t?: number): void;

    setView(view: string): void;

    setMixerGain(speech: number | null, background?: number | null, fadeSecs?: number): void;

    playGesture(name: string, opt?: Record<string, unknown>): void;

    playAnimation(url: string, opt?: Record<string, unknown>): Promise<void>;

    lipsyncGetProcessor(lang: string, path?: string): void;
    lipsync: Record<string, unknown>;

    addMixedMorphTarget(meshes: unknown[], name: string, sources: Record<string, number>, override?: boolean): void;
  }
}
