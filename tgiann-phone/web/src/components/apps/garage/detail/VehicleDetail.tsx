import { useRef } from "react";
import { uPx } from "@/lib/phoneUnits";
import DetailHeader, { HEADER_H } from "@/components/apps/garage/detail/DetailHeader";
import HeroStage, { HERO_STAGE_H } from "@/components/apps/garage/detail/HeroStage";
import IdentityBlock from "@/components/apps/garage/detail/IdentityBlock";
import QuickActions from "@/components/apps/garage/detail/QuickActions";
import MetersCard from "@/components/apps/garage/detail/MetersCard";
import ImpoundCard from "@/components/apps/garage/detail/ImpoundCard";
import RemoteCard from "@/components/apps/garage/detail/RemoteCard";
import InfoList from "@/components/apps/garage/detail/InfoList";
import PrimaryBar, { PRIMARY_BAR_H } from "@/components/apps/garage/detail/PrimaryBar";
import { closeVehicle, useGarage, type OriginRect } from "@/components/apps/garage/garageStore";
import { useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import { displayName, imageUrlOf, modelLabel, subtitle, vehicleClass } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface VehicleDetailProps {
  v: PhoneVehicle;
  origin: OriginRect | null;
  t: GarageTheme;
}

/** One vehicle: hero stage, identity, quick actions, condition, impound, key fob and details, with the state's main action pinned at the bottom. */
export default function VehicleDetail({ v, origin, t }: VehicleDetailProps) {
  const labels = useGarage((s) => s.labels);
  const imageUrl = useGarage((s) => s.imageUrl);
  const remote = useGarage((s) => s.remote);
  const shareEnabled = useGarage((s) => s.shareEnabled);
  const actions = useVehicleActions(v);
  const barRef = useRef<HTMLDivElement>(null);
  const scrollU = useRef(0);
  const name = displayName(v, labels);
  const model = modelLabel(v, labels);
  const brand = v.brand || labels[v.hash]?.brand;
  const canShare = shareEnabled && !v.shared;

  const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    scrollU.current = top / uPx();
    if (barRef.current) barRef.current.style.opacity = String(Math.min(1, Math.max(0, (scrollU.current - HERO_STAGE_H + HEADER_H + 40) / 40)));
  };

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <div className="ph-scroll absolute inset-0 overflow-x-hidden overflow-y-auto" onScroll={onScroll}>
        <HeroStage v={v} model={model} src={imageUrlOf(imageUrl, v.model)} origin={origin} scrollU={scrollU} t={t} />
        <IdentityBlock v={v} name={name} sub={v.nickname ? [brand, model].filter(Boolean).join(" ") : subtitle(v, labels)} t={t} onRename={() => actions.openSheet("rename")} />
        <div className="mt-[calc(var(--u)*22)] flex flex-col gap-[calc(var(--u)*22)]" style={{ paddingBottom: `calc(var(--u) * ${PRIMARY_BAR_H + 8})` }}>
          <QuickActions v={v} t={t} actions={actions} />
          {v.state === "impounded" && <ImpoundCard v={v} t={t} onRoute={() => void actions.route()} routing={actions.busy === "route"} />}
          <MetersCard v={v} t={t} />
          {remote?.enabled && <RemoteCard v={v} t={t} remote={remote} actions={actions} />}
          <InfoList v={v} model={[brand, model].filter(Boolean).join(" ")} cls={vehicleClass(v, labels)} t={t} canShare={canShare} onShare={() => actions.openSheet("share")} />
        </div>
      </div>
      <DetailHeader
        v={v}
        name={name}
        t={t}
        barRef={barRef}
        canShare={canShare}
        onBack={closeVehicle}
        onFavorite={() => void actions.toggleFavorite()}
        onRename={() => actions.openSheet("rename")}
        onShare={() => actions.openSheet("share")}
      />
      <PrimaryBar v={v} t={t} actions={actions} />
    </div>
  );
}
