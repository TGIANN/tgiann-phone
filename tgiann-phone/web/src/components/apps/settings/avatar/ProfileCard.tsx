import { useState } from "react";
import { Camera, ChevronRight } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card } from "@/components/apps/settings/parts";
import AvatarActionSheet from "@/components/apps/settings/avatar/AvatarActionSheet";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";

interface ProfileCardProps {
  name: string;
  phoneNumber: string;
}

/** Settings root account card: the photo opens the photo actions, the rest opens the profile page. */
export default function ProfileCard({ name, phoneNumber }: ProfileCardProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <Card>
      <div className="flex h-[calc(var(--u)*84)] w-full items-center gap-[calc(var(--u)*12)]">
        <Tooltip label={lang("UI_AVATAR_CHANGE")} side="bottom" className="inline-flex shrink-0">
          <button
            type="button"
            aria-label={lang("UI_AVATAR_CHANGE")}
            onClick={() => setSheetOpen(true)}
            className="group relative cursor-pointer rounded-full outline-none transition duration-150 active:scale-96"
          >
            <Avatar src={avatarUrl || undefined} name={name} className="size-[calc(var(--u)*52)]" />
            <span
              className="absolute -bottom-[calc(var(--u)*1)] -right-[calc(var(--u)*1)] flex size-[calc(var(--u)*20)] items-center justify-center rounded-full bg-[#0089ff] text-white transition duration-150 group-hover:brightness-110"
              style={{ boxShadow: `0 0 0 calc(var(--u)*2) ${t.card}` }}
            >
              <Camera className="w-[calc(var(--u)*11)]" strokeWidth={2.4} />
            </span>
          </button>
        </Tooltip>
        <button
          type="button"
          onClick={() => dispatch(pushSettingsPage("profile"))}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*12)] outline-none transition duration-150 focus-visible:opacity-70 active:opacity-60"
        >
          <span className="flex min-w-0 flex-1 flex-col items-start">
            <span className="w-full truncate text-left text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
              {name}
            </span>
            <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.muted }}>
              {phoneNumber}
            </span>
          </span>
          <ChevronRight className="w-[calc(var(--u)*18)] shrink-0" style={{ color: t.muted }} strokeWidth={2} />
        </button>
      </div>
      <AvatarActionSheet open={sheetOpen} onClose={() => setSheetOpen(false)} name={name} />
    </Card>
  );
}
