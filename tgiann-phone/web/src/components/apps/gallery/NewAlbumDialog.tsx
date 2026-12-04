import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { addAlbum, type GalleryAlbum } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { MOCK_ALBUM_CREATE } from "@/dev/mockNui";

const MAX_NAME = 40;

/** Name prompt of a new album; `onCreated` gets the saved album (to move the current picks into it). */
export default function NewAlbumDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (album: GalleryAlbum) => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const [name, setName] = useState("");

  const create = async () => {
    const clean = name.trim().slice(0, MAX_NAME);
    if (!clean) return;
    onClose();
    setName("");
    const album = await fetchNui<GalleryAlbum | null>("albumCreate", { name: clean }, { mockData: MOCK_ALBUM_CREATE, mockDelay: 200 });
    if (!album?.id) return;
    const saved = { ...album, name: album.name || clean };
    dispatch(addAlbum(saved));
    onCreated?.(saved);
  };

  return (
    <Dialog
      open={open}
      title={lang("UI_GAL_NEW_ALBUM")}
      onClose={onClose}
      actions={[
        { label: lang("UI_CANCEL"), onPress: onClose },
        { label: lang("UI_OK"), onPress: () => void create(), bold: true },
      ]}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void create()}
        maxLength={MAX_NAME}
        placeholder={lang("UI_GAL_ALBUM_NAME")}
        autoFocus
        className="w-full rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
        style={{ background: t.bg, color: t.text }}
      />
    </Dialog>
  );
}
