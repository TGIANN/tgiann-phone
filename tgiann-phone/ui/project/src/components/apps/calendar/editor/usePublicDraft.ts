import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { CalendarBoot, CalendarCoords, CalendarPublishPayload } from "@/types/calendar";
import { DAY_MS, LIMITS, atMinutes, defaultStartMinutes, isImageUrl, startOfDay } from "./editorUtils";

export type PublicField = "title" | "image" | "start" | "category" | "description" | "coords";

/** Public (tgiann-event) form state and validation, mirroring CreateEvent's server checks. */
export function usePublicDraft(presetDay: number, boot: CalendarBoot | null) {
  const lang = useLang();
  const blacklist = useAppSelector((s) => s.phone.avatarUrlBlacklist);
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [day, setDay] = useState(() => Math.max(presetDay, startOfDay(Date.now())));
  const [startMin, setStartMin] = useState(() => defaultStartMinutes(Math.max(presetDay, startOfDay(Date.now()))));
  const [typePick, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [coords, setCoords] = useState<CalendarCoords | null>(null);
  const [tried, setTried] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const types = boot?.eventTypes ?? [];
  const category = typePick || types[0]?.id || "";
  const start = atMinutes(day, startMin);
  const trimmed = title.trim();
  const body = description.trim();
  const url = image.trim();
  const lowerUrl = url.toLowerCase();
  const blocked = blacklist.some((entry) => entry && lowerUrl.includes(entry.toLowerCase()));

  const collectErrors = (at: number) => {
    const errors: Partial<Record<PublicField, string>> = {};
    if (trimmed.length < LIMITS.publicTitleMin || trimmed.length > LIMITS.publicTitle) errors.title = lang("UI_CAL_ED_ERR_TITLE_LEN", LIMITS.publicTitleMin, LIMITS.publicTitle);
    if (!isImageUrl(url)) errors.image = lang("UI_CAL_ED_ERR_IMAGE");
    else if (blocked) errors.image = lang("UI_CAL_ERR_IMAGE_BLOCKED");
    if (start <= at) errors.start = lang("UI_CAL_ED_ERR_PAST");
    else if (start > at + LIMITS.aheadDays * DAY_MS) errors.start = lang("UI_CAL_ED_ERR_TOO_FAR");
    if (!types.some((t) => t.id === category)) errors.category = lang("UI_CAL_ED_ERR_TYPE");
    if (body.length < LIMITS.publicDescriptionMin || body.length > LIMITS.publicDescription) errors.description = lang("UI_CAL_ED_ERR_DESC_LEN", LIMITS.publicDescriptionMin, LIMITS.publicDescription);
    if (!coords) errors.coords = lang("UI_CAL_ED_ERR_COORDS");
    return errors;
  };

  const payload = (): CalendarPublishPayload => ({
    title: trimmed,
    description: body,
    image: url,
    start,
    category,
    coords: coords ?? { x: 0, y: 0, z: 0 },
  });

  return {
    title, setTitle,
    image, setImage, url, blocked,
    day, setDay,
    startMin, setStartMin,
    category, setCategory, types,
    description, setDescription,
    coords, setCoords,
    start,
    errors: tried ? collectErrors(now) : blocked ? { image: lang("UI_CAL_ERR_IMAGE_BLOCKED") } : {},
    validate: () => {
      const at = Date.now();
      setNow(at);
      setTried(true);
      return Object.keys(collectErrors(at)).length === 0;
    },
    payload,
  };
}

export type PublicDraft = ReturnType<typeof usePublicDraft>;
