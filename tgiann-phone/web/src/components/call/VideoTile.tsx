import { useEffect, useRef } from "react";
import { Loader2, MicOff, Pause } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";

interface VideoTileProps {
  stream: MediaStream | null;
  name: string;
  avatar?: string;
  /** Stream on its way: spinner over the avatar. */
  connecting?: boolean;
  /** Text under the avatar while there is no picture ("Camera Off"). */
  offText?: string;
  /** They muted their mic: small badge. */
  muted?: boolean;
  /** They put the call on hold: dimmed with a pause glyph and this text. */
  pausedText?: string;
  /** Selfie preview: mirrored like a real front camera. */
  mirror?: boolean;
  /** Name badge (group grid tiles only). */
  label?: string;
  /** Avatar diameter in design units. */
  avatarSize?: number;
  className?: string;
  onClick?: () => void;
}

/** One participant's picture: a <video> bound to the MediaStream, the avatar while nothing plays. */
export default function VideoTile({ stream, name, avatar, connecting = false, offText, muted = false, pausedText, mirror = false, label, avatarSize = 96, className, onClick }: VideoTileProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    if (stream) void el.play().catch(() => {});
    return () => {
      el.srcObject = null;
    };
  }, [stream]);

  return (
    <div onClick={onClick} className={cn("relative overflow-hidden bg-[#15171b]", className)}>
      {stream ? (
        <video ref={ref} autoPlay playsInline muted className={cn("absolute inset-0 size-full object-cover", mirror && "-scale-x-100")} />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[calc(var(--u)*10)]">
          <div className="shrink-0" style={{ width: `calc(var(--u) * ${avatarSize})`, height: `calc(var(--u) * ${avatarSize})` }}>
            <Avatar src={avatar} name={name} initialSize={avatarSize * 0.38} className="size-full" />
          </div>
          {connecting ? (
            <Loader2 className="w-[calc(var(--u)*18)] animate-spin text-white/70" strokeWidth={2.2} />
          ) : (
            offText && <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-white/60">{offText}</span>
          )}
        </div>
      )}
      {pausedText && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[calc(var(--u)*6)] bg-black/60">
          <Pause className="w-[calc(var(--u)*26)] text-white" strokeWidth={2} />
          <span className="text-[calc(var(--u)*13)] font-medium text-white">{pausedText}</span>
        </div>
      )}
      {muted && (
        <span className="absolute left-[calc(var(--u)*10)] top-[calc(var(--u)*10)] flex size-[calc(var(--u)*24)] items-center justify-center rounded-full bg-black/50 text-white">
          <MicOff className="w-[calc(var(--u)*13)]" strokeWidth={2.2} />
        </span>
      )}
      {label && (
        <span className="absolute bottom-[calc(var(--u)*8)] left-[calc(var(--u)*8)] max-w-[85%] truncate rounded-full bg-black/45 px-[calc(var(--u)*8)] py-[calc(var(--u)*3)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium text-white">
          {label}
        </span>
      )}
    </div>
  );
}
