import type { AppDispatch } from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { openApp } from "@/store/phoneSlice";
import { openVehicle } from "@/components/apps/garage/garageStore";

const notif = (message: string, plate: string) => addNotification({ app: "garage", title: "Garage", message, clickData: { app: "garage", plate } });

/** The server-side Garage notifications (tap them to open the vehicle) and direct detail jumps. */
export const GARAGE_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch) => void }[] = [
  { label: "Notif: impounded", run: (dispatch) => dispatch(notif("Your Buffalo was impounded", "07BUF330")) },
  { label: "Notif: valet arrived", run: (dispatch) => dispatch(notif("Your Night Fury has arrived", "46EEK572")) },
  { label: "Notif: shared with you", run: (dispatch) => dispatch(notif("Marlo Keane shared a Dominator with you", "51DOM918")) },
  {
    label: "Open garaged (Zentorno)",
    run: (dispatch) => {
      openVehicle("46EEK572");
      dispatch(openApp("garage"));
    },
  },
  {
    label: "Open out (Sultan)",
    run: (dispatch) => {
      openVehicle("12SUL771");
      dispatch(openApp("garage"));
    },
  },
];
