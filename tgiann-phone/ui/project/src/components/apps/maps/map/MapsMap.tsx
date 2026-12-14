import { useMemo, useState } from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { Map } from "@/components/ui/map/map";
import { baseMapOptions, DEFAULT_ZOOM } from "@/lib/maps/crs";
import { ensureMapCss } from "@/lib/maps/mapCss";
import { gameMapStyle } from "@/lib/maps/tiles";
import { useMapStyle } from "@/components/apps/maps/mapsTheme";
import MapBridge from "@/components/apps/maps/map/MapBridge";
import StyleTiles from "@/components/apps/maps/map/StyleTiles";
import PlaceMarkers from "@/components/apps/maps/map/PlaceMarkers";
import LayerMarkers from "@/components/apps/maps/map/LayerMarkers";
import RouteLayer from "@/components/apps/maps/map/RouteLayer";
import SelectedPin from "@/components/apps/maps/map/SelectedPin";
import SelfMarker from "@/components/apps/maps/map/SelfMarker";
import FocusController from "@/components/apps/maps/map/FocusController";

const LEGION_SQUARE = { x: 195, y: -933 };

/** The Maps map: mapcn Map (MapLibre, WebGL tiles), React DOM markers; player and route layers update imperatively from the store. */
export default function MapsMap({ dark }: { dark: boolean }) {
  const store = useStore<RootState>();
  const style = useMapStyle();
  const tileUrl = useAppSelector((s) => s.maps.tileUrl);
  const maxNativeZoom = useAppSelector((s) => s.maps.maxNativeZoom);
  const [options] = useState(() => {
    ensureMapCss();
    return baseMapOptions(store.getState().maps.position ?? LEGION_SQUARE, DEFAULT_ZOOM);
  });
  // Day and night live in one style; StyleTiles shows the right set as soon as a style loads. Only a new tile source rebuilds the style
  const mapStyle = useMemo(() => gameMapStyle("day", { tileUrl, maxNativeZoom }), [tileUrl, maxNativeZoom]);

  return (
    // MapLibre's own CSS makes the map container position: relative, so the absolute box is a wrapper
    <div className="absolute inset-0 z-0">
      {/* A click drops a pin, so a double click does not zoom (it would drop and zoom at once) */}
      <Map {...options} doubleClickZoom={false} theme="light" styles={{ light: mapStyle }}>
        <MapBridge />
        <StyleTiles style={style} />
        <PlaceMarkers />
        <LayerMarkers />
        <RouteLayer dark={dark} />
        <SelectedPin />
        <SelfMarker dark={dark} />
        <FocusController />
      </Map>
    </div>
  );
}
