import { useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import type { LocationShare, PersonLocation } from "@/types/maps";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setMarkers } from "@/store/mapsSlice";
import { mapsPeopleBoot, mapsPeopleWatch, type PeopleBoot, type PeopleUpdate } from "@/components/apps/maps/mapsApi";
import { identityOf } from "@/components/apps/maps/find/usePersonIdentity";
import { useNuiMessage } from "@/components/apps/maps/find/useNuiMessage";

/** One row of the People list: whoever shares with the viewer, or the viewer shares with. */
export interface PersonEntry {
  number: string;
  serverName?: string;
  serverAvatar?: string;
  /** They share their location with the viewer. */
  theirs?: LocationShare;
  /** The viewer shares with them. */
  mine?: LocationShare;
  location?: PersonLocation;
}

const EMPTY: PeopleBoot = { sharingWith: [], sharedWithMe: [], requests: [] };

// Kept across tab switches so the list does not flash empty while it refreshes
let bootCache: PeopleBoot | null = null;
let locationCache: Record<string, PersonLocation> = {};

const alive = (share: LocationShare, now: number) => share.expiresAt == null || share.expiresAt > now;

/** People data of the Find tab: boot, live positions while mounted, share changes, the map's people layer. */
export function useFindPeople() {
  const dispatch = useAppDispatch();
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const store = useStore<RootState>();
  const [boot, setBoot] = useState<PeopleBoot | null>(bootCache);
  const [locations, setLocations] = useState<Record<string, PersonLocation>>(locationCache);
  const [now, setNow] = useState(() => Date.now());

  const reload = useCallback(() => {
    mapsPeopleBoot()
      .then((res) => {
        const next = { sharingWith: res?.sharingWith ?? [], sharedWithMe: res?.sharedWithMe ?? [], requests: res?.requests ?? [] };
        bootCache = next;
        setBoot(next);
      })
      .catch(() => setBoot((b) => b ?? EMPTY));
  }, []);

  useEffect(() => {
    reload();
    void mapsPeopleWatch(true).catch(() => {});
    const clock = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearInterval(clock);
      void mapsPeopleWatch(false).catch(() => {});
      dispatch(setMarkers({ layer: "people", markers: [] }));
    };
  }, [reload, dispatch]);

  useNuiMessage<PeopleUpdate>("mapsPeople", (data) => {
    if (!Array.isArray(data?.people)) return;
    const next: Record<string, PersonLocation> = {};
    for (const p of data.people) if (p?.number) next[p.number] = p;
    locationCache = next;
    setLocations(next);
  });

  useNuiMessage("mapsSharesChanged", () => reload());

  const data = boot ?? EMPTY;

  const entries = useMemo(() => {
    const byNumber = new Map<string, PersonEntry>();
    const entry = (share: LocationShare) => {
      const e = byNumber.get(share.number) ?? { number: share.number };
      e.serverName ??= share.name;
      e.serverAvatar ??= share.avatarUrl;
      byNumber.set(share.number, e);
      return e;
    };
    for (const share of data.sharedWithMe) if (alive(share, now)) entry(share).theirs = share;
    for (const share of data.sharingWith) if (alive(share, now)) entry(share).mine = share;
    const list = [...byNumber.values()].map((e) => ({ ...e, location: e.theirs ? locations[e.number] : undefined }));
    const name = (e: PersonEntry) => identityOf(store.getState(), e.number, e.serverName, e.serverAvatar).name;
    return list.sort((a, b) => Number(Boolean(b.location)) - Number(Boolean(a.location)) || name(a).localeCompare(name(b)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, locations, now, contacts]);

  useEffect(() => {
    const markers = entries
      .filter((e) => e.location)
      .map((e) => {
        const id = identityOf(store.getState(), e.number, e.serverName, e.serverAvatar);
        const loc = e.location as PersonLocation;
        return { id: `person:${e.number}`, x: loc.x, y: loc.y, kind: "person" as const, label: id.name, avatarUrl: id.avatarUrl, color: loc.online ? undefined : "#8e8e93", onClickAction: `find:person:${e.number}` };
      });
    dispatch(setMarkers({ layer: "people", markers }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, contacts, dispatch]);

  return {
    loaded: boot !== null,
    entries,
    requests: data.requests,
    sharingWith: data.sharingWith.filter((s) => alive(s, now)),
    now,
    reload,
  };
}
