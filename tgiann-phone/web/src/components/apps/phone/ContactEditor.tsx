import { useState } from "react";
import {
  Briefcase, Cake, ChevronDown, Mail, MessageSquareText, Music2, Phone, Quote, StickyNote, UserRound, X,
} from "lucide-react";
import type { ContactStore } from "@/types/phone";
import { useAppSelector, usePhoneNumberCheck } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";

import GlassButton from "@/components/GlassButton";
import GlassDropdown from "@/components/GlassDropdown";
import Dialog from "@/components/Dialog";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { PillInput, PillSelect, PillTextarea } from "@/components/apps/phone/ContactField";
import ContactPhotoButton from "@/components/apps/phone/ContactPhotoButton";
import { useContactEditorOptions } from "@/components/apps/phone/useContactEditorOptions";
import { useContactEditorActions } from "@/components/apps/phone/useContactEditorActions";

type DropdownId = "store" | "ringtone" | "texttone" | null;

/** New/edit contact screen (Figma 273:6391): save-to store, base + extra fields. */
export default function ContactEditor() {
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const editorOpen = useAppSelector((s) => s.contacts.editorOpen);
  const prefill = useAppSelector((s) => s.contacts.editorPrefill);
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const isNumber = usePhoneNumberCheck();
  const ringtones = useAppSelector((s) => s.phone.ringtones);
  const textTones = useAppSelector((s) => s.phone.textTones);

  const editing = typeof editorOpen === "number" ? contacts.find((c) => c.id === editorOpen) : undefined;
  const { defaultStore, storeLabels, storeItems, toneLabel, toneItems } = useContactEditorOptions();
  const [store, setStore] = useState<ContactStore>(editing?.store ?? defaultStore);
  const [name, setName] = useState(prefill?.name ?? editing?.name ?? "");
  const [number, setNumber] = useState(prefill?.number ?? editing?.number ?? "");
  const [birthday, setBirthday] = useState(editing?.birthday ?? "");
  const [company, setCompany] = useState(editing?.company ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [pronouns, setPronouns] = useState(editing?.pronouns ?? "");
  const [ringtoneId, setRingtoneId] = useState(editing?.ringtoneId ?? "");
  const [texttoneId, setTexttoneId] = useState(editing?.texttoneId ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [showMore, setShowMore] = useState(Boolean(editing?.birthday || editing?.company || editing?.email || editing?.pronouns || editing?.ringtoneId || editing?.texttoneId || editing?.notes));
  const [dropdown, setDropdown] = useState<DropdownId>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const edge = useScrollEdge();
  const { save: submit, remove, close, busy, error, clearError } = useContactEditorActions(editing);

  const onFormScroll = (e: React.UIEvent<HTMLElement>) => {
    edge.onScroll(e);
    setScrolled(e.currentTarget.scrollTop > 30);
  };

  const valid = name.trim().length > 0 && isNumber(number.replace(/\D/g, ""));

  const save = () => {
    if (!valid) return;
    void submit({ store, name: name.trim(), number: number.replace(/\D/g, ""), birthday, company, email, pronouns, ringtoneId, texttoneId, notes });
  };

  const doDelete = () => {
    setConfirmDelete(false);
    void remove();
  };

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex items-center justify-between">
        <GlassButton variant={dark ? "glass" : "white"} onPress={close}>
          <X className="w-[calc(var(--u)*22)]" strokeWidth={2} />
        </GlassButton>
        <p
          className={cn(
            "absolute left-1/2 text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium -translate-x-1/2 transition-opacity duration-200",
            scrolled && "opacity-0"
          )}
          style={{ color: dark ? "#ffffff" : "#111111" }}
        >
          {lang(editing ? "UI_CT_TITLE" : "UI_CT_NEW")}
        </p>
        <button
          onClick={save}
          disabled={!valid || busy}
          className="cursor-pointer text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] text-[#0089ff] transition duration-150 hover:opacity-70 active:opacity-50 disabled:cursor-default disabled:opacity-40"
        >
          {lang("UI_DONE")}
        </button>
      </div>

      <div
        onScroll={onFormScroll}
        className="absolute inset-x-0 top-0 bottom-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex flex-col items-center gap-[calc(var(--u)*16)] pt-[calc(var(--u)*144)]">
          <ContactPhotoButton contact={editing} name={name.trim()} number={number} />
          <button
            onClick={() => setDropdown("store")}
            className="flex cursor-pointer items-center gap-[calc(var(--u)*8)] transition duration-150 active:opacity-60"
          >
            <span className="text-[calc(var(--u)*16)]" style={{ color: "#6c6c6c" }}>
              {lang("UI_CT_SAVE_TO")}
            </span>
            <span className="max-w-[calc(var(--u)*170)] truncate text-[calc(var(--u)*16)] font-medium" style={{ color: dark ? "#6b7280" : "#1a1a1a" }}>
              {storeLabels[store]}
            </span>
            <span className="flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center rounded-full" style={{ background: dark ? "#1f2228" : "#ffffff" }}>
              <ChevronDown className="w-[calc(var(--u)*13)]" strokeWidth={2.2} style={{ color: t.text }} />
            </span>
          </button>

          <div className="flex w-full flex-col gap-[calc(var(--u)*12)]">
            <PillInput icon={UserRound} placeholder={lang("UI_CT_NAME")} value={name} onChange={setName} />
            <PillInput icon={Phone} placeholder={lang("UI_CT_NUMBER")} value={number} onChange={(v) => setNumber(v.replace(/[^\d\s()+-]/g, ""))} inputMode="tel" />
            {showMore && (
              <>
                <PillInput icon={Cake} placeholder={lang("UI_CT_BIRTHDAY")} value={birthday} onChange={setBirthday} />
                <PillInput icon={Briefcase} placeholder={lang("UI_CT_COMPANY")} value={company} onChange={setCompany} />
                <PillInput icon={Mail} placeholder={lang("UI_CT_EMAIL")} value={email} onChange={setEmail} inputMode="email" />
                <PillInput icon={Quote} placeholder={lang("UI_CT_PRONOUNS")} value={pronouns} onChange={setPronouns} />
                <PillSelect icon={Music2} label={lang("UI_CT_RINGTONE")} value={toneLabel(ringtones, ringtoneId)} onPress={() => setDropdown("ringtone")} />
                <PillSelect icon={MessageSquareText} label={lang("UI_CT_TEXTTONE")} value={toneLabel(textTones, texttoneId)} onPress={() => setDropdown("texttone")} />
                <PillTextarea icon={StickyNote} placeholder={lang("UI_CT_NOTES")} value={notes} onChange={setNotes} />
              </>
            )}
          </div>

          <button
            onClick={() => setShowMore((v) => !v)}
            className="flex cursor-pointer items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*4)] transition duration-150 hover:opacity-70 active:opacity-50"
            style={{ color: t.muted }}
          >
            <span className="text-[calc(var(--u)*16)]">{lang(showMore ? "UI_CT_SHOW_LESS" : "UI_CT_SHOW_MORE")}</span>
            <ChevronDown className={cn("w-[calc(var(--u)*16)] transition-transform duration-200", showMore && "rotate-180")} strokeWidth={2} />
          </button>

          {editing && (
            <button
              onClick={() => setConfirmDelete(true)}
              className="cursor-pointer text-[calc(var(--u)*15)] font-medium text-[#ff453a] transition duration-150 hover:opacity-70 active:opacity-50"
            >
              {lang("UI_CT_DELETE")}
            </button>
          )}
        </div>
      </div>

      <GlassDropdown
        open={dropdown === "store"}
        onClose={() => setDropdown(null)}
        items={storeItems}
        selected={store}
        onSelect={(key) => setStore(key as ContactStore)}
        variant={dark ? "glass" : "white"}
        className="left-1/2 top-[calc(var(--u)*330)] -translate-x-1/2"
      />
      <GlassDropdown
        open={dropdown === "ringtone"}
        onClose={() => setDropdown(null)}
        items={toneItems(ringtones)}
        selected={ringtoneId}
        onSelect={setRingtoneId}
        variant={dark ? "glass" : "white"}
        className="left-1/2 top-[calc(var(--u)*450)] -translate-x-1/2"
      />
      <GlassDropdown
        open={dropdown === "texttone"}
        onClose={() => setDropdown(null)}
        items={toneItems(textTones)}
        selected={texttoneId}
        onSelect={setTexttoneId}
        variant={dark ? "glass" : "white"}
        className="left-1/2 top-[calc(var(--u)*500)] -translate-x-1/2"
      />

      <Dialog
        open={confirmDelete}
        title={lang("UI_CT_DELETE_CONFIRM_TITLE")}
        message={lang("UI_CT_DELETE_CONFIRM_DESC")}
        onClose={() => setConfirmDelete(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirmDelete(false) },
          { label: lang("UI_CT_DELETE"), onPress: doDelete, danger: true, bold: true },
        ]}
      />
      <Dialog
        open={error !== null}
        title={lang("UI_CT_TITLE")}
        message={error ?? ""}
        onClose={clearError}
        actions={[{ label: lang("UI_OK"), onPress: clearError, bold: true }]}
      />
    </div>
  );
}
