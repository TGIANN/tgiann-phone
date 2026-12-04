import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import Dialog, { type DialogAction } from "@/components/Dialog";
import MapsPanel from "@/components/apps/maps/find/MapsPanel";
import FindHeader from "@/components/apps/maps/find/FindHeader";
import ShareFlowSheets from "@/components/apps/maps/find/ShareFlowSheets";
import PeopleList from "@/components/apps/maps/find/people/PeopleList";
import PersonCard from "@/components/apps/maps/find/people/PersonCard";
import DeviceList from "@/components/apps/maps/find/devices/DeviceList";
import DeviceCard from "@/components/apps/maps/find/devices/DeviceCard";
import LostModeSheet from "@/components/apps/maps/find/devices/LostModeSheet";
import MeSection from "@/components/apps/maps/find/me/MeSection";
import { useFindPeople } from "@/components/apps/maps/find/useFindPeople";
import { useFindDevices } from "@/components/apps/maps/find/useFindDevices";
import { useShareFlow } from "@/components/apps/maps/find/useShareFlow";
import { subscribeFindIntent, takeFindIntent } from "@/lib/maps/findIntent";
import { subscribeMapTap, subscribeMarkerClick } from "@/lib/maps/markerEvents";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { FIND_START, navFromIntent, navFromMarker, type FindCard, type FindNav, type FindSection } from "@/components/apps/maps/find/findNav";
import { identityOf } from "@/components/apps/maps/find/usePersonIdentity";

type Confirm = { title: string; message: string; label: string; run: () => void } | null;

/** Find tab: People / Devices / Me in a panel over the map, live while mounted. */
export default function FindTab() {
  const anim = useAnim();
  const lang = useLang();
  const t = useFindTheme();
  const locationSharing = useAppSelector((s) => s.phone.locationSharing);
  const store = useStore<RootState>();
  const people = useFindPeople();
  const devices = useFindDevices();
  const flow = useShareFlow(people.reload);
  const [nav, setNav] = useState<FindNav>(FIND_START);
  const [lostDeviceId, setLostDeviceId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const { section, card, highlight } = nav;
  const setSection = (next: FindSection) => setNav({ section: next, card: null, highlight: null });
  const setCard = (next: FindCard) => setNav((n) => ({ ...n, card: next }));

  // Notification taps (queued before or while the tab is up) and people / device marker clicks
  useEffect(() => {
    const apply = () => {
      const intent = takeFindIntent();
      if (intent) setNav(navFromIntent(intent));
    };
    queueMicrotask(apply);
    const offIntent = subscribeFindIntent(apply);
    const offTap = subscribeMapTap(() => setNav((n) => (n.card ? { ...n, card: null } : n)));
    const offMarker = subscribeMarkerClick((marker) => {
      const next = navFromMarker(marker.onClickAction);
      if (next) setNav(next);
    });
    return () => {
      offIntent();
      offMarker();
      offTap();
    };
  }, []);

  // Escape closes an open person / device card (sheets and alerts above it first)
  useHomeEscape(() => {
    if (!card || lostDeviceId !== null || confirm !== null) return false;
    setCard(null);
    return true;
  });

  const nameOf = (number: string) => {
    const entry = people.entries.find((e) => e.number === number);
    return identityOf(store.getState(), number, entry?.serverName, entry?.serverAvatar).name;
  };

  const person = card?.kind === "person" ? people.entries.find((e) => e.number === card.number) : undefined;
  const device = card?.kind === "device" ? devices.devices.find((d) => d.deviceId === card.deviceId) : undefined;
  const lostDevice = devices.devices.find((d) => d.deviceId === lostDeviceId) ?? null;
  const viewKey = person ? `person:${person.number}` : device ? `device:${device.deviceId}` : section;

  const askStop = (shareId: number, number: string) =>
    setConfirm({ title: lang("UI_MAPS_STOP_SHARING"), message: lang("UI_MAPS_STOP_SHARING_DESC", nameOf(number)), label: lang("UI_MAPS_STOP"), run: () => void flow.stop(shareId) });
  const askRemove = (shareId: number, number: string) =>
    setConfirm({ title: lang("UI_MAPS_REMOVE_PERSON", nameOf(number)), message: lang("UI_MAPS_REMOVE_DESC", nameOf(number)), label: lang("UI_MAPS_REMOVE"), run: () => void flow.stop(shareId) });

  const confirmActions: DialogAction[] = confirm
    ? [
        { label: lang("UI_CANCEL"), onPress: () => setConfirm(null) },
        {
          label: confirm.label,
          danger: true,
          bold: true,
          onPress: () => {
            confirm.run();
            setConfirm(null);
          },
        },
      ]
    : [];

  const body = person ? (
    <PersonCard
      entry={person}
      now={people.now}
      onShare={() => flow.shareWith(person.number, person.serverName, person.serverAvatar)}
      onStopMine={() => person.mine && askStop(person.mine.id, person.number)}
      onRemoveTheirs={() => person.theirs && askRemove(person.theirs.id, person.number)}
      onRequest={() => flow.request(person.number)}
    />
  ) : device ? (
    <DeviceCard device={device} now={people.now} onLostMode={() => setLostDeviceId(device.deviceId)} onError={flow.fail} />
  ) : section === "people" && !locationSharing ? (
    <p className="px-[calc(var(--u)*24)] pt-[calc(var(--u)*40)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
      {lang("UI_LOCATION_SHARING_OFF")}
    </p>
  ) : section === "people" ? (
    <PeopleList
      entries={people.entries}
      requests={people.requests}
      loaded={people.loaded}
      now={people.now}
      highlightRequest={highlight}
      onOpen={(number) => setCard({ kind: "person", number })}
      onAccept={flow.accept}
      onDecline={flow.decline}
      onShare={() => flow.openPicker("share")}
      onRequest={() => flow.openPicker("request")}
    />
  ) : section === "devices" ? (
    <DeviceList devices={devices.devices} loaded={devices.loaded} now={people.now} onOpen={(deviceId) => setCard({ kind: "device", deviceId })} />
  ) : (
    <MeSection
      shares={people.sharingWith}
      now={people.now}
      busy={flow.busy}
      onShare={() => flow.openPicker("share")}
      onStop={(share) => askStop(share.id, share.number)}
      onStopAll={() =>
        setConfirm({ title: lang("UI_MAPS_STOP_ALL_TITLE"), message: lang("UI_MAPS_STOP_ALL_DESC"), label: lang("UI_MAPS_STOP_ALL"), run: () => void flow.stopAll(people.sharingWith.map((s) => s.id)) })
      }
    />
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      <MapsPanel
        header={
          <FindHeader
            section={section}
            onSection={setSection}
            back={Boolean(person || device)}
            onBack={() => setCard(null)}
            requests={people.requests.length}
          />
        }
      >
        <AnimatePresence initial={false}>
          <motion.div key={viewKey} {...anim.crossfade} className="absolute inset-0">
            {body}
          </motion.div>
        </AnimatePresence>
      </MapsPanel>
      <div className="pointer-events-auto">
        <ShareFlowSheets flow={flow} />
        <LostModeSheet
          device={lostDevice}
          onClose={() => setLostDeviceId(null)}
          onError={flow.fail}
          onDone={(deviceId, lostMode) => {
            devices.patch(deviceId, { lostMode });
            setLostDeviceId(null);
          }}
        />
        <Dialog open={confirm !== null} title={confirm?.title ?? ""} message={confirm?.message} onClose={() => setConfirm(null)} actions={confirmActions} />
      </div>
    </div>
  );
}
