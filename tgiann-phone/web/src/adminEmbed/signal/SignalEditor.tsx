import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Tip from "@radix-ui/react-tooltip";
import { LoaderCircle, RotateCw } from "lucide-react";
import type { MapPoint, MapStyle } from "@/types/maps";
import { embedAction, useEmbedData, type ActionResult } from "@/adminEmbed/bridge";
import SignalMap from "@/adminEmbed/signal/SignalMap";
import SignalSidebar from "@/adminEmbed/signal/SignalSidebar";
import SignalInspector from "@/adminEmbed/signal/SignalInspector";
import SignalToolbar from "@/adminEmbed/signal/SignalToolbar";
import { Button } from "@/adminEmbed/signal/controls";
import { TextsContext, useT } from "@/adminEmbed/signal/texts";
import { ADMIN, listOf, type SignalHereAction, type SignalKind, type SignalMapAction, type SignalSelection, type SignalStatus, type SignalTool, type SignalTower, type SignalZone } from "@/adminEmbed/signal/signalTypes";

/** Server answer of a write, inside the action result (client/signal.lua). */
type WriteResult = { ok: boolean; key?: string; msgKey?: string };

const run = <T,>(values: Record<string, unknown>) => embedAction<T>("signal", values);

/** Cell signal map editor of tgiann-phone inside the admin panel: list on the left, the game map on the right.
 *  Towers and zones come from the panel's records (live); every edit is one "signal" action. */
export default function SignalEditor() {
  const [status, setStatus] = useState<SignalStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchStatus = useCallback(() => void run<SignalStatus>({ op: "status", texts: true }).then((res) => (res.ok && res.value ? setStatus(res.value) : setFailed(true))), []);
  useEffect(fetchStatus, [fetchStatus]);
  const load = () => {
    setFailed(false);
    fetchStatus();
  };

  if (!status) {
    return (
      <div className="flex h-full items-center justify-center font-inter text-[1.2vh]" style={{ background: ADMIN.side, color: ADMIN.text50 }}>
        {failed ? (
          // no texts yet (they come with the status that failed): an icon only
          <Button onClick={load} className="w-[3.2vh] px-0">
            <RotateCw style={{ width: "1.2vh", height: "1.2vh" }} />
          </Button>
        ) : (
          <LoaderCircle className="animate-spin" style={{ width: "2vh", height: "2vh" }} />
        )}
      </div>
    );
  }
  return (
    <TextsContext.Provider value={status.texts}>
      <Tip.Provider>
        <Editor status={status} />
      </Tip.Provider>
    </TextsContext.Provider>
  );
}

function Editor({ status }: { status: SignalStatus }) {
  const t = useT();
  const data = useEmbedData();
  const towers = useMemo(() => listOf<SignalTower>(data?.records.signalTowers), [data]);
  const zones = useMemo(() => listOf<SignalZone>(data?.records.signalZones), [data]);
  const [here, setHere] = useState<MapPoint | null>({ x: status.x, y: status.y });
  const [bars, setBars] = useState<number | null>(status.active ? status.bars : null);
  const [preview, setPreview] = useState(status.preview);
  const [selection, setSelection] = useState<SignalSelection>(null);
  const [tool, setTool] = useState<SignalTool>("select");
  const [style, setStyle] = useState<MapStyle>("night");
  const [focus, setFocus] = useState<{ point: MapPoint; seq: number } | null>({ point: { x: status.x, y: status.y }, seq: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef(0);
  const [tiles] = useState(() => ({ tileUrl: status.tileUrl, maxNativeZoom: status.maxNativeZoom }));

  const moveTo = useCallback((point: MapPoint) => setFocus((prev) => ({ point, seq: (prev?.seq ?? 0) + 1 })), []);

  const showError = useCallback(
    (key?: string) => {
      window.clearTimeout(toastTimer.current);
      setToast(t(key ?? "UI_ADMIN_SIGNAL_ERR_FAILED"));
      toastTimer.current = window.setTimeout(() => setToast(null), 3500);
    },
    [t],
  );
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /** Where the admin stands and their bars, measured in their game now (no server read). */
  const refresh = (center = false) =>
    void run<SignalStatus>({ op: "status" }).then((res) => {
      if (!res.ok || !res.value) return;
      const point = { x: res.value.x, y: res.value.y };
      setHere(point);
      setBars(res.value.active ? res.value.bars : null);
      if (center) moveTo(point);
    });

  /** A write; the records change through the panel, the answer only carries the new key or the refusal.
   *  The admin's bars are measured again after it, an edit can change them. */
  const write = async (values: Record<string, unknown>): Promise<WriteResult | null> => {
    const res = (await run<WriteResult>(values)) as ActionResult<WriteResult>;
    if (res.ok && res.value?.ok) {
      refresh();
      return res.value;
    }
    showError(res.value?.msgKey ?? res.msgKey);
    return null;
  };

  const created = (kind: SignalKind) => (res: WriteResult | null) => {
    if (res?.key) setSelection({ kind, id: res.key });
  };

  const placeAt = (kind: SignalKind, point: MapPoint) => {
    if (kind === "tower") void write({ op: "addTower", ...point }).then(created("tower"));
    else void write({ op: "addZone", ...point, type: "sphere" }).then(created("zone"));
  };

  const menu = (action: SignalMapAction, point: MapPoint) => {
    if (action === "teleport") void run({ op: "teleport", ...point }).then((res) => (res.ok ? refresh() : showError()));
    else placeAt(action, point);
  };

  const addHere = (action: SignalHereAction) => {
    const done = (kind: SignalKind) => (res: WriteResult | null) => {
      created(kind)(res);
      if (res) refresh(true);
    };
    if (action === "tower") void write({ op: "addTower", here: true }).then(done("tower"));
    else void write({ op: "addZone", here: true, type: action }).then(done("zone"));
  };

  const tower = selection?.kind === "tower" ? towers.find((p) => p.id === selection.id) : undefined;
  const zone = selection?.kind === "zone" ? zones.find((p) => p.id === selection.id) : undefined;

  const pick = (kind: SignalKind, id: string) => {
    setSelection({ kind, id });
    const row = kind === "tower" ? towers.find((p) => p.id === id) : zones.find((p) => p.id === id);
    if (row) moveTo(row);
  };

  const togglePreview = (on: boolean) => {
    setPreview(on);
    void run<{ preview: boolean }>({ op: "preview", on }).then((res) => setPreview(res.ok && res.value ? res.value.preview : !on));
  };

  return (
    <div className="relative flex h-full font-inter text-white select-none">
      <SignalSidebar towers={towers} zones={zones} active={status.active} here={here} selection={selection} onPick={pick} />
      <div className="relative min-w-0 flex-1">
        <SignalMap
          towers={towers}
          zones={zones}
          selection={selection}
          tool={tool}
          style={style}
          tiles={tiles}
          here={here}
          focus={focus}
          onSelect={setSelection}
          onPlace={(point) => {
            setTool("select");
            placeAt(tool === "tower" ? "tower" : "zone", point);
          }}
          onMenu={menu}
          onMove={(kind, id, point) =>
            void write({ op: "move", kind, key: id, ...point }).then((res) => {
              // refused: the marker goes back to where the record still is
              if (!res) setSelection((prev) => (prev ? { ...prev } : prev));
            })
          }
        />
        <SignalToolbar
          tool={tool}
          onTool={setTool}
          onAddHere={addHere}
          onLocate={() => refresh(true)}
          bars={bars}
          preview={preview}
          onPreview={togglePreview}
          style={style}
          onStyle={setStyle}
        />
        {selection && (tower || zone) && (
          <SignalInspector
            key={`${selection.kind}:${selection.id}`}
            kind={selection.kind}
            tower={tower}
            zone={zone}
            onUpdate={(patch) => void write({ op: "update", kind: selection.kind, key: selection.id, ...patch })}
            onGo={() => {
              const row = tower ?? zone;
              if (row) void run({ op: "teleport", x: row.x, y: row.y, z: row.z }).then((res) => (res.ok ? refresh() : showError()));
            }}
            onMoveHere={() => void write({ op: "move", kind: selection.kind, key: selection.id, here: true, mlo: zone?.type === "mlo" })}
            onRemove={() => {
              const { kind, id } = selection;
              void write({ op: "remove", kind, key: id }).then((res) => {
                if (res) setSelection((prev) => (prev?.kind === kind && prev.id === id ? null : prev));
              });
            }}
            onClose={() => setSelection(null)}
          />
        )}
        {toast && (
          <div role="status" className="absolute bottom-[1.6vh] left-1/2 z-[6] -translate-x-1/2 rounded-[0.6vh] px-[1.4vh] py-[0.9vh] text-[1.1vh] text-white [box-shadow:0_0.6vh_2vh_rgba(0,0,0,0.45)]" style={{ background: "#3a1414" }}>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
