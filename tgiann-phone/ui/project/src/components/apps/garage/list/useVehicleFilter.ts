import { useMemo } from "react";
import { displayName, subtitle } from "@/components/apps/garage/vehicleText";
import type { GarageFilter, GarageSort, PhoneVehicle, VehicleLabel } from "@/components/apps/garage/garageTypes";

const MATCH: Record<GarageFilter, (v: PhoneVehicle) => boolean> = {
  all: () => true,
  garaged: (v) => v.state === "garaged",
  out: (v) => v.state === "out",
  impounded: (v) => v.state === "impounded",
  shared: (v) => !!v.shared || (v.sharedWith?.length ?? 0) > 0,
  favorites: (v) => v.favorite,
};

const FILTER_KEYS = Object.keys(MATCH) as GarageFilter[];

/** Search (name, model, brand, plate) + state filter + sort; favourites stay pinned on top. Counts follow the search. */
export function useVehicleFilter(vehicles: PhoneVehicle[], labels: Record<number, VehicleLabel>, filter: GarageFilter, sort: GarageSort, query: string) {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    const searched = q ? vehicles.filter((v) => `${displayName(v, labels)} ${subtitle(v, labels)} ${v.model} ${v.plate}`.toLowerCase().includes(q)) : vehicles;
    const counts = Object.fromEntries(FILTER_KEYS.map((key) => [key, searched.filter(MATCH[key]).length])) as Record<GarageFilter, number>;
    const order = new Map(vehicles.map((v, i) => [v.plate, i]));
    const rows = searched.filter(MATCH[filter]).sort((a, b) => {
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
      if (sort === "name") return displayName(a, labels).localeCompare(displayName(b, labels));
      if (sort === "fuel") return a.fuel - b.fuel;
      return (order.get(a.plate) ?? 0) - (order.get(b.plate) ?? 0);
    });
    return { rows, counts };
  }, [vehicles, labels, filter, sort, query]);
}
