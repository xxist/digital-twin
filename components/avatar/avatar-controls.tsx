"use client";

import { useState } from "react";
import { Volume2, VolumeX, Monitor, MonitorOff, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;
type PlaybackSpeed = (typeof SPEED_OPTIONS)[number];

interface AvatarControlsProps {
  onMuteToggle?: (muted: boolean) => void;
  onAvatarToggle?: (enabled: boolean) => void;
  onSpeedChange?: (speed: number) => void;
  avatarEnabled?: boolean;
}

export function AvatarControls({
  onMuteToggle,
  onAvatarToggle,
  onSpeedChange,
  avatarEnabled = true,
}: AvatarControlsProps) {
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const handleMute = () => {
    const next = !muted;
    setMuted(next);
    onMuteToggle?.(next);
  };

  const handleAvatarToggle = () => {
    onAvatarToggle?.(!avatarEnabled);
  };

  const handleSpeedCycle = () => {
    const idx = SPEED_OPTIONS.indexOf(speed);
    const nextSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(nextSpeed);
    onSpeedChange?.(nextSpeed);
  };

  return (
    <div className="absolute bottom-3 right-3 flex gap-1.5 z-10">
      <Button
        variant="ghost"
        size="icon"
        onClick={handleMute}
        className="h-8 w-8 rounded-full bg-background-dark/60 text-foreground-light/70 hover:text-foreground-light hover:bg-background-dark/80 backdrop-blur-sm"
        aria-label={muted ? "Unmute avatar" : "Mute avatar"}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleSpeedCycle}
        className="h-8 w-8 rounded-full bg-background-dark/60 text-foreground-light/70 hover:text-foreground-light hover:bg-background-dark/80 backdrop-blur-sm relative"
        aria-label={`Playback speed: ${speed}x`}
        title={`Speed: ${speed}x`}
      >
        <Gauge className="h-4 w-4" />
        {speed !== 1 && (
          <span className="absolute -top-1 -right-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-accent-yellow px-0.5 text-[8px] font-bold text-background-dark leading-none">
            {speed}x
          </span>
        )}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleAvatarToggle}
        className="h-8 w-8 rounded-full bg-background-dark/60 text-foreground-light/70 hover:text-foreground-light hover:bg-background-dark/80 backdrop-blur-sm"
        aria-label={avatarEnabled ? "Disable 3D avatar" : "Enable 3D avatar"}
      >
        {avatarEnabled ? <Monitor className="h-4 w-4" /> : <MonitorOff className="h-4 w-4" />}
      </Button>
    </div>
  );
}
