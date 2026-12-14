import { useState } from "react";
import { motion } from "motion/react";
import { faArrowUpFromBracket } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import { FaIcon } from "@/components/ui/FaIcon";
import { MarqueeText } from "@/components/common/MarqueeText";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { TILE_BG } from "@/components/tgiPanel/CcParts";

const TILE_FADE = { hidden: { opacity: 0 }, shown: { opacity: 1 } };

/** Own card like the Settings profile row: the card opens the profile page, the round button shares the number. */
export function CcProfile({ name, phoneNumber, onOpen, onShare }: { name: string; phoneNumber: string; onOpen: () => void; onShare: () => void }) {
  const lang = useLang();
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const [hovered, setHovered] = useState(false);
  return (
    <TgiGlass
      as={motion.div}
      blur={10}
      rim
      variants={TILE_FADE}
      className="col-span-4 flex h-[calc(var(--u)*72)] items-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*24)] pr-[calc(var(--u)*12)] pl-[calc(var(--u)*6)]"
      style={{ background: TILE_BG }}
    >
      <button
        type="button"
        onClick={onOpen}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className="flex h-[calc(var(--u)*60)] min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] pl-[calc(var(--u)*8)] text-left transition-[background-color,transform,translate,scale,rotate] duration-150 hover:bg-white/10 active:scale-97"
      >
        <Avatar src={avatarUrl || undefined} name={name} className="size-[calc(var(--u)*44)] shrink-0" />
        <span className="min-w-0 flex-1 text-white">
          <MarqueeText text={name} hovered={hovered} className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" />
          <span className="block truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-white/60">
            {lang("UI_TDROP_MY_NUMBER")} · {formatPhoneNumber(phoneNumber)}
          </span>
        </span>
      </button>
      <Tooltip label={lang("UI_CC_SHARE_NUMBER")} side="bottom">
        <button
          type="button"
          aria-label={lang("UI_CC_SHARE_NUMBER")}
          onClick={onShare}
          className="flex size-[calc(var(--u)*44)] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0a84ff] text-white transition-[filter,transform,translate,scale,rotate] duration-150 hover:brightness-110 active:scale-92"
        >
          <FaIcon icon={faArrowUpFromBracket} className="size-[calc(var(--u)*17)]" />
        </button>
      </Tooltip>
    </TgiGlass>
  );
}
