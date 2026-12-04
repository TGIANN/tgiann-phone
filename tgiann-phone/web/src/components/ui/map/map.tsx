import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from "react";
import { Map as GlMap, type MapOptions, type StyleSpecification } from "maplibre-gl";
import "@/lib/maps/maplibreWorker";
import { cn } from "@/lib/utils";
import { MapContext, type MapTheme } from "@/components/ui/map/mapContext";

/* mapcn Map (mapcn.dev, shadcn registry) trimmed for the phone: the theme comes from the phone settings (no document
   or system detection), there is no Carto default (every phone map passes its own style), the worker ships with the
   build and the loader is left to the caller. Children render once the instance exists; layer children wait for
   `isLoaded` from useMap. */

type MapStyleOption = string | StyleSpecification;

type MapProps = {
  children?: ReactNode;
  className?: string;
  theme: MapTheme;
  styles: { light: MapStyleOption; dark?: MapStyleOption };
} & Omit<MapOptions, "container" | "style">;

const Map = forwardRef<GlMap | null, MapProps>(function Map({ children, className, theme, styles, ...props }, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<GlMap | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isStyleLoaded, setIsStyleLoaded] = useState(false);
  const currentStyleRef = useRef<MapStyleOption | null>(null);
  const style = theme === "dark" ? (styles.dark ?? styles.light) : styles.light;
  const initial = useRef({ style, props });

  useImperativeHandle(ref, () => mapInstance as GlMap, [mapInstance]);

  useEffect(() => {
    if (!containerRef.current) return;
    currentStyleRef.current = initial.current.style;
    const map = new GlMap({ container: containerRef.current, style: initial.current.style, renderWorldCopies: false, attributionControl: false, ...initial.current.props });
    const onStyleLoad = () => setIsStyleLoaded(true);
    const onLoad = () => setIsLoaded(true);
    map.on("load", onLoad);
    map.on("style.load", onStyleLoad);
    setMapInstance(map);
    return () => {
      map.off("load", onLoad);
      map.off("style.load", onStyleLoad);
      map.remove();
      setIsLoaded(false);
      setIsStyleLoaded(false);
      setMapInstance(null);
    };
  }, []);

  // A new style object (theme or source change) is a full reload: layer children tear down and re-add on `style.load`
  useEffect(() => {
    if (!mapInstance || currentStyleRef.current === style) return;
    currentStyleRef.current = style;
    setIsStyleLoaded(false);
    mapInstance.setStyle(style, { diff: false });
  }, [mapInstance, style]);

  const contextValue = useMemo(() => ({ map: mapInstance, isLoaded: isLoaded && isStyleLoaded, resolvedTheme: theme }), [mapInstance, isLoaded, isStyleLoaded, theme]);

  return (
    <MapContext.Provider value={contextValue}>
      <div ref={containerRef} className={cn("relative h-full w-full", className)}>
        {mapInstance && children}
      </div>
    </MapContext.Provider>
  );
});

export { Map };
