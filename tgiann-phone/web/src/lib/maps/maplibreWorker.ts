import { getWorkerUrl, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

/* MapLibre's tile worker ships with the build (one bundled file next to the page) instead of loading from unpkg. */
if (!getWorkerUrl()) setWorkerUrl(workerUrl);
