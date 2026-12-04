import useLocalStorageState from "use-local-storage-state";

/** The player has dropped a pin once: the "click the map" hint stops showing. */
export const usePinHintSeen = () => useLocalStorageState<boolean>("tgiann-phone.mapsPinHintSeen", { defaultValue: false });
