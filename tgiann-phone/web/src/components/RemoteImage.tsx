import { faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { useLang } from "@/hooks/useLang";
import { useStreamerHides } from "@/lib/streamer";
import { useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { ImageOff } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { cn } from "@/lib/utils";
import { avatarSrc } from "@lib-shared/tgiAvatar/tgiAvatarRender";

/** Urls that already failed once, never requested again this session. */
const failedUrls = new Set<string>();

interface RemoteImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> {
  /** Remote url; empty or broken urls render the fallback instead. */
  src?: string | null;
  /** Custom fallback (Avatar initial etc.). Default: muted box with a broken-image glyph. */
  fallback?: ReactNode;
  /** Extra classes for the default fallback box (explicit size when the img sizes itself by content). */
  fallbackClassName?: string;
  /** Glyph size in u units. */
  iconSize?: number;
  /** Small caption under the glyph (lang text). */
  label?: string;
  /** The player's own photo (gallery, chat media...): streamer mode blurs it until it is tapped. */
  personal?: boolean;
}

/** Every remote picture goes through here: player uploads, avatars, chat media.
 *  Broken links show a themed placeholder instead of the browser's broken icon,
 *  and a url that failed is not retried on re-render. TGI Avatar codes are drawn locally. */
export default function RemoteImage({ src: value, fallback, fallbackClassName, iconSize = 22, label, className, draggable = false, alt = "", personal = false, ...rest }: RemoteImageProps) {
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const streamerPhotos = useStreamerHides("photos");
  const [revealed, setRevealed] = useState(false);
  const lang = useLang();
  const src = avatarSrc(value);
  // Url that failed in this instance, a new src resets the state without an effect
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src || failedUrls.has(src);

  if (src && !failed && personal && streamerPhotos && !revealed) {
    return (
      <span className={cn("relative block overflow-hidden select-none", className)} style={rest.style}>
        <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full object-cover" style={{ filter: "blur(calc(var(--u) * 14))", transform: "scale(1.1)" }} />
        <button
          type="button"
          aria-label={lang("UI_STREAMER_TAP_TO_SHOW")}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setRevealed(true);
          }}
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*4)] bg-[rgba(0,0,0,0.25)] text-white transition-colors duration-150 hover:bg-[rgba(0,0,0,0.35)]"
        >
          <FaIcon icon={faEyeSlash} className="size-[calc(var(--u)*18)]" />
        </button>
      </span>
    );
  }

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        draggable={draggable}
        onError={() => {
          failedUrls.add(src);
          setFailedSrc(src);
        }}
        className={cn("select-none", className)}
        {...rest}
      />
    );
  }

  if (fallback !== undefined) return <>{fallback}</>;

  return (
    <span
      role="img"
      aria-label={label ?? alt}
      className={cn("flex flex-col items-center justify-center gap-[calc(var(--u)*4)] overflow-hidden select-none", className, fallbackClassName)}
      style={{ background: dark ? "#1f2228" : "#e9eaee", color: dark ? "#6b7280" : "#9ca3af" }}
    >
      <ImageOff strokeWidth={1.6} style={{ width: `calc(var(--u) * ${iconSize})` }} />
      {label && <span className="px-[calc(var(--u)*8)] text-center text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)]">{label}</span>}
    </span>
  );
}
