import { useAppDispatch } from "@/app/hooks";
import { setFullscreenItems } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import RemoteImage from "@/components/RemoteImage";
import { useChatTheme } from "@/components/chat/useChatTheme";

interface ChatMediaGridProps {
  urls: string[];
  /** Message id, keys the viewer items (negative ids never collide with gallery media). */
  messageId: number;
  time: number;
}

const MAX_TILES = 4;

/** Photos of one message, WhatsApp style: a single photo stays natural, two sit
 *  side by side, three put one wide on top, four or more fill a 2x2 grid and
 *  the last tile counts the rest. Any tile opens the viewer at that photo. */
export default function ChatMediaGrid({ urls, messageId, time }: ChatMediaGridProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { shape } = useChatTheme();
  const radiusVar = { "--chat-mr": shape.mediaRadius } as React.CSSProperties;

  const open = (index: number) =>
    dispatch(
      setFullscreenItems({
        items: urls.map((url, i) => ({ id: -(messageId * 100 + i), url, type: "image", createdAt: time })),
        index,
      })
    );

  if (urls.length === 1) {
    return (
      <button onClick={() => open(0)} className="cursor-pointer transition duration-150 hover:opacity-90 active:opacity-75" style={radiusVar}>
        <RemoteImage personal
          src={urls[0]}
          className="max-h-[calc(var(--u)*280)] max-w-[calc(var(--u)*230)] rounded-[calc(var(--u)*var(--chat-mr))] object-cover"
          fallbackClassName="h-[calc(var(--u)*120)] w-[calc(var(--u)*180)]"
          label={lang("UI_IMAGE_UNAVAILABLE")}
        />
      </button>
    );
  }

  const tiles = urls.slice(0, MAX_TILES);
  const rest = urls.length - MAX_TILES;

  return (
    <div className="grid w-[calc(var(--u)*230)] grid-cols-2 gap-[calc(var(--u)*3)] overflow-hidden rounded-[calc(var(--u)*var(--chat-mr))]" style={radiusVar}>
      {tiles.map((url, i) => {
        const wide = urls.length === 3 && i === 0;
        const overflow = rest > 0 && i === MAX_TILES - 1;
        return (
          <button
            key={i}
            onClick={() => open(i)}
            className={cn(
              "relative h-[calc(var(--u)*113)] cursor-pointer overflow-hidden bg-black/10 transition duration-150 hover:opacity-90 active:opacity-75",
              wide && "col-span-2"
            )}
          >
            <RemoteImage personal src={url} className="size-full object-cover" iconSize={18} />
            {overflow && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[calc(var(--u)*22)] font-semibold text-white">
                +{rest}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
