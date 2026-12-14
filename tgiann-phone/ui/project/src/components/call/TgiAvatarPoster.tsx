import type { TgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { renderTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarRender";

/** Contact poster of a caller with a TGI Avatar: their color fills the screen and the face sits large under the name. */
export default function TgiAvatarPoster({ tgiAvatar }: { tgiAvatar: TgiAvatar }) {
  const bg = `#${tgiAvatar.bg ?? "c0e8ff"}`;
  return (
    <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(180deg, ${bg} 0%, ${bg} 55%, #1c1c1e 100%)` }}>
      <img
        src={renderTgiAvatar({ ...tgiAvatar, bg: null }, false)}
        alt=""
        draggable={false}
        className="absolute top-[calc(var(--u)*250)] left-1/2 size-[calc(var(--u)*270)] -translate-x-1/2 select-none [filter:drop-shadow(0_calc(var(--u)*10)_calc(var(--u)*20)_rgba(0,0,0,0.25))]"
      />
    </div>
  );
}
