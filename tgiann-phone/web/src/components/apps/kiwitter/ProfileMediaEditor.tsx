import { Camera, X } from "lucide-react";
import Avatar from "@/components/Avatar";
import RemoteImage from "@/components/RemoteImage";
import Tooltip from "@/components/Tooltip";
import { useSocialTheme } from "@/components/social/socialTheme";
import { PROFILE_BANNER_H } from "@/components/social/ProfileHeader";

interface ProfileMediaEditorProps {
  name: string;
  avatarUrl: string;
  bannerUrl: string;
  changeLabel: string;
  clearLabel: string;
  onPick: (field: "avatarUrl" | "bannerUrl") => void;
  onClear: (field: "avatarUrl" | "bannerUrl") => void;
}

const OVERLAY = "rgba(0,0,0,0.35)";
const BUTTON = "rgba(15,20,25,0.75)";

/** Banner with a centred camera button and the avatar overlapping it, camera button on top, X to clear. */
export default function ProfileMediaEditor({
  name,
  avatarUrl,
  bannerUrl,
  changeLabel,
  clearLabel,
  onPick,
  onClear,
}: ProfileMediaEditorProps) {
  const t = useSocialTheme();

  const cameraButton = (field: "avatarUrl" | "bannerUrl", size: number) => (
    <Tooltip
      label={changeLabel}
      side="bottom"
      className="absolute inset-0 flex items-center justify-center"
    >
      <button
        type="button"
        aria-label={changeLabel}
        onClick={() => onPick(field)}
        className="flex cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:opacity-85 active:scale-92"
        style={{
          width: `calc(var(--u) * ${size})`,
          height: `calc(var(--u) * ${size})`,
          background: BUTTON,
        }}
      >
        <Camera className="size-[55%]" strokeWidth={2} />
      </button>
    </Tooltip>
  );

  const clearButton = (field: "avatarUrl" | "bannerUrl", className: string) => (
    <Tooltip label={clearLabel} side="left" className={className}>
      <button
        type="button"
        aria-label={clearLabel}
        onClick={() => onClear(field)}
        className="flex size-[calc(var(--u)*28)] cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:opacity-85 active:scale-92"
        style={{ background: BUTTON }}
      >
        <X className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
      </button>
    </Tooltip>
  );

  return (
    <div className="flex flex-col">
      <div
        className="relative w-full overflow-hidden"
        style={{
          height: `calc(var(--u) * ${PROFILE_BANNER_H})`,
          background: `linear-gradient(135deg, ${t.accent} 0%, ${t.accent}55 100%)`,
        }}
      >
        {bannerUrl && (
          <RemoteImage
            src={bannerUrl}
            fallback={null}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: OVERLAY }}
        />
        {cameraButton("bannerUrl", 44)}
        {bannerUrl &&
          clearButton(
            "bannerUrl",
            "absolute top-[calc(var(--u)*10)] right-[calc(var(--u)*10)]",
          )}
      </div>
      <div className="flex items-start px-[calc(var(--u)*20)]">
        <span
          className="relative z-10 -mt-[calc(var(--u)*43)] rounded-full p-[calc(var(--u)*4)]"
          style={{ background: t.bg }}
        >
          <span className="relative block overflow-hidden rounded-full">
            <Avatar
              src={avatarUrl || null}
              name={name}
              initialSize={30}
              className="size-[calc(var(--u)*80)]"
            />
            <span
              aria-hidden
              className="absolute inset-0 rounded-full"
              style={{ background: OVERLAY }}
            />
            {cameraButton("avatarUrl", 38)}
          </span>
          {avatarUrl && clearButton("avatarUrl", "absolute top-0 right-0")}
        </span>
      </div>
    </div>
  );
}
