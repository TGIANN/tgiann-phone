import { useEffect, useMemo, useRef, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Phone, Plus, Search, MoreVertical, Share2, Star, X } from "lucide-react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import type { ContactsListResult, FixedLineEntry, PhoneContact } from "@/types/phone";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setContacts, setContactEditor } from "@/store/contactsSlice";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import { startCall } from "@/lib/call";
import { formatPhoneNumber } from "@/lib/format";
import { MOCK_CONTACTS_LIST } from "@/dev/mockNui";
import Avatar from "@/components/Avatar";
import GlassButton from "@/components/GlassButton";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import VirtualList from "@/components/VirtualList";
import ContactRow from "@/components/apps/phone/ContactRow";
import AlphabetIndex from "@/components/apps/phone/AlphabetIndex";

type RowItem =
  | { kind: "count" }
  | { kind: "profile" }
  | { kind: "star" }
  | { kind: "services" }
  | { kind: "service"; line: FixedLineEntry; divider: boolean }
  | { kind: "letter"; letter: string }
  // section keeps row keys unique — a favorite appears in both the favorites and letter groups
  | { kind: "contact"; contact: PhoneContact; divider: boolean; section: "fav" | "list" };

const letterOf = (name: string) => {
  const first = name.trim().charAt(0).toUpperCase();
  return first >= "A" && first <= "Z" ? first : "#";
};

/** Contacts tab (Figma 273:4715): profile, favorites, letter groups + index rail. `tabBar` keeps the list above the Phone tab bar. */
export default function ContactsView({ tabBar = true }: { tabBar?: boolean }) {
  const dispatch = useAppDispatch();
  const requestTDrop = useRequestTDrop();
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const loaded = useAppSelector((s) => s.contacts.loaded);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const accountEmail = useAppSelector((s) => s.phone.accountEmail);
  const myNumber = useAppSelector((s) => s.phone.phoneNumber);
  const allLines = useAppSelector((s) => s.phone.fixedLines);
  const fixedLines = useMemo(() => allLines.filter((l) => l.pinned !== false), [allLines]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, { wait: 250 });
  const scrollToIndexRef = useRef<((index: number) => void) | null>(null);
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const query = debouncedSearch.trim().toLowerCase();
  const listKey = `${searchOpen}|${query}`;
  const edge = useScrollEdge(listKey);
  const [scrolledKey, setScrolledKey] = useState(listKey);
  if (scrolledKey !== listKey) {
    setScrolledKey(listKey);
    setScrolled(false);
  }

  const onListScroll = (e: React.UIEvent<HTMLElement>) => {
    edge.onScroll(e);
    setScrolled(e.currentTarget.scrollTop > 40);
  };

  // Opening search or typing rebuilds the rows — jump back to the top so the
  // edge dim and the scroll position stay in sync
  useEffect(() => {
    if (scrollElRef.current) scrollElRef.current.scrollTop = 0;
  }, [searchOpen, query]);

  useEffect(() => {
    if (loaded) return;
    fetchNui<ContactsListResult>("contactsList", {}, { mockData: MOCK_CONTACTS_LIST, mockDelay: 250 })
      .then((res) => {
        if (res?.ok) dispatch(setContacts(res.contacts ?? []));
      })
      .catch(() => {});
  }, [loaded, dispatch]);

  const { rows, letterIndex, present, favIndex } = useMemo(() => {
    const rows: RowItem[] = [];
    const letterIndex: Record<string, number> = {};
    const present = new Set<string>();
    let favIndex = 0;

    if (query) {
      const digits = query.replace(/\D/g, "") || " ";
      const lines = fixedLines.filter((l) => l.label.toLowerCase().includes(query) || l.number.includes(digits));
      lines.forEach((line, i) => rows.push({ kind: "service", line, divider: i < lines.length - 1 }));
      const matches = contacts.filter((c) => c.name.toLowerCase().includes(query) || c.number.includes(digits));
      matches.forEach((contact, i) => rows.push({ kind: "contact", contact, divider: i < matches.length - 1, section: "list" }));
      return { rows, letterIndex, present, favIndex };
    }

    rows.push({ kind: "count" }, { kind: "profile" });

    // Fixed lines (police, ambulance...) pinned above everyone's contacts
    if (fixedLines.length > 0) {
      rows.push({ kind: "services" });
      fixedLines.forEach((line, i) => rows.push({ kind: "service", line, divider: i < fixedLines.length - 1 }));
    }

    const favorites = contacts.filter((c) => c.favorite);
    if (favorites.length > 0) {
      favIndex = rows.length;
      rows.push({ kind: "star" });
      favorites.forEach((contact, i) => rows.push({ kind: "contact", contact, divider: i < favorites.length - 1, section: "fav" }));
    }

    let currentLetter = "";
    contacts.forEach((contact, i) => {
      const letter = letterOf(contact.name);
      present.add(letter);
      if (letter !== currentLetter) {
        currentLetter = letter;
        letterIndex[letter] = rows.length;
        rows.push({ kind: "letter", letter });
      }
      const next = contacts[i + 1];
      rows.push({ kind: "contact", contact, divider: next ? letterOf(next.name) === letter : false, section: "list" });
    });

    return { rows, letterIndex, present, favIndex };
  }, [contacts, fixedLines, query]);

  const jumpToLetter = (letter: string) => {
    // No contacts under that letter — fall through to the next one that has some
    const start = letter.charCodeAt(0);
    for (let code = start; code <= 90; code++) {
      const index = letterIndex[String.fromCharCode(code)];
      if (index !== undefined) {
        scrollToIndexRef.current?.(index);
        return;
      }
    }
  };

  const renderRow = (row: RowItem) => {
    if (row.kind === "count") {
      return (
        <p className="pb-[calc(var(--u)*12)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)]" style={{ color: dark ? "#ffffff" : "#111111" }}>
          {lang("UI_CT_COUNT").replace("%s", String(contacts.length))}
        </p>
      );
    }
    if (row.kind === "profile") {
      return (
        <div className="relative">
          <div className="flex h-[calc(var(--u)*48)] items-center gap-[calc(var(--u)*8)]">
            <Avatar src={avatarUrl} name={profileName || accountEmail} initialSize={15} className="size-[calc(var(--u)*32)] shrink-0" />
            <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
              {profileName || accountEmail || ""}
            </span>
            {/* TDrop your own number */}
            {myNumber && (
              <button
                onClick={() =>
                  requestTDrop({
                    kind: "number",
                    name: profileName || (accountEmail ? accountEmail.split("@")[0] : lang("UI_TDROP_MY_NUMBER")),
                    number: myNumber,
                  })
                }
                className="flex size-[calc(var(--u)*30)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60 active:scale-90"
                style={{ color: t.muted }}
              >
                <Share2 className="w-[calc(var(--u)*17)]" strokeWidth={1.9} />
              </button>
            )}
          </div>
          <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*40)] right-0 h-px" style={{ background: t.divider }} />
        </div>
      );
    }
    if (row.kind === "services") {
      return (
        <div className="flex h-[calc(var(--u)*42)] items-end pb-[calc(var(--u)*9)]">
          <span className="text-[calc(var(--u)*13)] font-medium uppercase tracking-wide" style={{ color: t.muted }}>
            {lang("UI_CT_SERVICES")}
          </span>
        </div>
      );
    }
    if (row.kind === "service") {
      return (
        <div className="relative">
          <button
            onClick={() => void startCall(row.line.number)}
            className="flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center gap-[calc(var(--u)*8)] transition duration-150 active:opacity-60"
          >
            <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full bg-[#34c759] text-white">
              <Phone className="w-[calc(var(--u)*15)]" fill="currentColor" strokeWidth={0} />
            </span>
            <span className="flex min-w-0 flex-col items-start">
              <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
                {row.line.label}
              </span>
              <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
                {formatPhoneNumber(row.line.number)}
              </span>
            </span>
          </button>
          {row.divider && <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*40)] right-0 h-px" style={{ background: t.divider }} />}
        </div>
      );
    }
    if (row.kind === "star") {
      // Sized like the letter headers so the favorites section sits on the same rhythm
      return (
        <div className="flex h-[calc(var(--u)*42)] items-end pb-[calc(var(--u)*9)]">
          <Star className="w-[calc(var(--u)*16)] text-[#f6b100]" fill="currentColor" strokeWidth={0} />
        </div>
      );
    }
    if (row.kind === "letter") {
      return (
        <p className="flex h-[calc(var(--u)*42)] items-end pb-[calc(var(--u)*8)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)]" style={{ color: dark ? "#ffffff" : "#111111" }}>
          {row.letter}
        </p>
      );
    }
    return <ContactRow contact={row.contact} divider={row.divider} />;
  };

  return (
    <>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      {searchOpen ? (
        <div
          className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*14)]"
          style={{ background: dark ? "#1f2228" : "#ffffff" }}
        >
          <Search className="w-[calc(var(--u)*18)] shrink-0" style={{ color: t.muted }} strokeWidth={2} />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang("UI_CT_SEARCH")}
            className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none placeholder:opacity-50"
            style={{ color: t.text }}
          />
          <button
            onClick={() => {
              setSearchOpen(false);
              setSearch("");
            }}
            className="flex size-[calc(var(--u)*24)] shrink-0 cursor-pointer items-center justify-center transition duration-150 hover:opacity-60 active:scale-90"
            style={{ color: t.muted }}
          >
            <X className="w-[calc(var(--u)*18)]" strokeWidth={2.2} />
          </button>
        </div>
      ) : (
        <div className="absolute right-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex items-center gap-[calc(var(--u)*48)]">
          {/* Scrolling swaps the header title for the contact count (same size, crossfade) */}
          <div className="relative h-[calc(var(--u)*25)]">
            <p
              className={cn(
                "whitespace-nowrap text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium transition-opacity duration-200",
                scrolled && "opacity-0"
              )}
              style={{ color: dark ? "#ffffff" : "#111111" }}
            >
              {lang("UI_CT_TITLE")}
            </p>
            <p
              className={cn(
                "absolute right-0 top-0 whitespace-nowrap text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium transition-opacity duration-200",
                !scrolled && "opacity-0"
              )}
              style={{ color: dark ? "#ffffff" : "#111111" }}
            >
              {lang("UI_CT_COUNT").replace("%s", String(contacts.length))}
            </p>
          </div>
          <div className="flex items-center gap-[calc(var(--u)*8)]">
            <GlassButton variant={dark ? "glass" : "white"} onPress={() => setSearchOpen(true)}>
              <Search className="w-[calc(var(--u)*20)]" strokeWidth={2} />
            </GlassButton>
            <GlassButton variant={dark ? "glass" : "white"}>
              <MoreVertical className="w-[calc(var(--u)*22)]" strokeWidth={2} />
            </GlassButton>
          </div>
        </div>
      )}

      <VirtualList
        items={rows}
        estimateSize={52}
        paddingStart={124}
        paddingEnd={110}
        onScroll={onListScroll}
        scrollToIndexRef={scrollToIndexRef}
        scrollElRef={scrollElRef}
        getItemKey={(row, i) =>
          row.kind === "contact" ? `${row.section}${row.contact.id}` : row.kind === "service" ? `svc${row.line.number}` : row.kind === "letter" ? `l${row.letter}` : `${row.kind}${i}`
        }
        renderItem={renderRow}
        empty={
          <p className="pt-[calc(var(--u)*240)] text-center text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
            {lang("UI_CT_EMPTY")}
          </p>
        }
        className={cn("absolute inset-x-0 top-0 pl-[calc(var(--u)*16)] pr-[calc(var(--u)*28)]", tabBar ? "bottom-[calc(var(--u)*96)]" : "bottom-0")}
      />

      {!query && <AlphabetIndex present={present} onJump={jumpToLetter} onJumpFavorites={() => scrollToIndexRef.current?.(favIndex)} />}

      <button
        onClick={() => dispatch(setContactEditor("new"))}
        className="absolute right-[calc(var(--u)*32)] top-[calc(var(--u)*684)] z-10 flex size-[calc(var(--u)*48)] cursor-pointer items-center justify-center rounded-[calc(var(--u)*24)] bg-[#0089ff] text-white transition duration-150 hover:brightness-110 active:scale-92"
      >
        <Plus className="w-[calc(var(--u)*24)]" strokeWidth={2.2} />
      </button>
    </>
  );
}
