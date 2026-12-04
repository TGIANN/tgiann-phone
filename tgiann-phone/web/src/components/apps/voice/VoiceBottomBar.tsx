import type { ComponentProps } from "react";
import {
  FolderInput,
  PenLine,
  Share2,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import type { VoiceFolder } from "@/store/voiceSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useBlurFx } from "@/hooks/useBlurFx";
import { cn } from "@/lib/utils";
import RecordButton from "@/components/apps/voice/RecordButton";
import { VoiceMoveMenu } from "@/components/apps/voice/VoiceMenus";
import { TgiGlass } from "@/components/glass/TgiGlass";

interface VoiceBottomBarProps {
  selecting: boolean;
  selectedCount: number;
  folders: VoiceFolder[];
  recording: boolean;
  onRecord: () => void;
  onShare: () => void;
  onMove: (folderId: number | null) => void;
  onRename: () => void;
  onDelete: () => void;
}

function BarButton({
  icon: Icon,
  onPress,
  disabled,
  danger,
  className,
  ...rest
}: {
  icon: LucideIcon;
  onPress?: () => void;
  danger?: boolean;
} & ComponentProps<"button">) {
  const t = useSettingsTheme();
  return (
    <button
      {...rest}
      onClick={onPress ?? rest.onClick}
      disabled={disabled}
      className={cn(
        "flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:opacity-50 disabled:cursor-default disabled:opacity-35",
        className,
      )}
      style={{ color: danger ? "#fd5068" : t.text }}
    >
      <Icon className="w-[calc(var(--u)*24)]" strokeWidth={2} />
    </button>
  );
}

/** Translucent bottom bar (Figma 36:1181): the record disc, or the four
 *  selection actions share / move / rename / delete (56:686). */
export default function VoiceBottomBar({
  selecting,
  selectedCount,
  folders,
  recording,
  onRecord,
  onShare,
  onMove,
  onRename,
  onDelete,
}: VoiceBottomBarProps) {
  const light = useAppSelector((s) => s.settings.theme) === "light";
  const blurFx = useBlurFx();
  const none = selectedCount === 0;

  return (
    <TgiGlass
      blur={6}
      className={cn(
        "absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*88)] items-center justify-center gap-[calc(var(--u)*16)] pb-[calc(var(--u)*24)]",
      )}
      style={{
        background: light
          ? blurFx
            ? "rgba(255,255,255,0.7)"
            : "#ffffff"
          : blurFx
            ? "rgba(31,34,40,0.7)"
            : "#1f2228",
        boxShadow: "0 calc(var(--u)*-6) calc(var(--u)*20) rgba(37,99,235,0.08)",
      }}
    >
      {selecting ? (
        <>
          <BarButton icon={Share2} onPress={onShare} disabled={none} />
          <VoiceMoveMenu folders={folders} onMove={onMove} disabled={none}>
            <BarButton icon={FolderInput} disabled={none} />
          </VoiceMoveMenu>
          <BarButton
            icon={PenLine}
            onPress={onRename}
            disabled={selectedCount !== 1}
          />
          <BarButton icon={Trash2} onPress={onDelete} disabled={none} danger />
        </>
      ) : (
        <RecordButton recording={recording} onPress={onRecord} />
      )}
    </TgiGlass>
  );
}
