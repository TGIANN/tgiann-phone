import { createContext, useContext } from "react";

/** The phone is put away (or hidden for the camera): its tree is skipped by the renderer, so timers that only animate should pause. */
export const PhoneParkedContext = createContext(false);

export const usePhoneParked = () => useContext(PhoneParkedContext);
