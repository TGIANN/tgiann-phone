import type { AppDispatch } from "@/app/store";
import { setLostMode } from "@/store/phoneSlice";
import { addNotification } from "@/store/notifSlice";
import { setMapsTab } from "@/store/mapsSlice";
import { setFindIntent } from "@/lib/maps/findIntent";

/** Find / Lost Mode / location sharing states for the browser. */
export const MAPS_FIND_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch) => void }[] = [
  {
    label: "Lost Mode: on (lock screen)",
    run: (dispatch) => dispatch(setLostMode({ message: "This phone has been lost. Please call me, reward offered.", number: "5551230142" })),
  },
  { label: "Lost Mode: off", run: (dispatch) => dispatch(setLostMode(null)) },
  {
    label: "TDrop: location request",
    run: (dispatch) =>
      dispatch(
        addNotification({
          app: "tdrop",
          title: "Marlo Keats",
          message: "wants to share a location with you",
          actions: true,
          avatarUrl: "",
          detail: { title: "Del Perro Pier", subtitle: "Location" },
          clickData: { type: "tdrop", requestId: 7, location: { x: -1600, y: -1050, label: "Del Perro Pier" } },
        })
      ),
  },
  {
    label: "Find: open location request",
    run: (dispatch) => {
      setFindIntent({ request: 31 });
      dispatch(setMapsTab("find"));
    },
  },
];
