/* Website demo switches kept in the visitor's browser (demo menu). Sounds start off in the demo, on in vite dev. */

const SOUND_KEY = "demoSounds";

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

let soundsOn = __PHONE_MOCK__ && !import.meta.env.DEV ? read(SOUND_KEY) === "1" : true;

export const demoSoundsOn = () => soundsOn;

export function setDemoSounds(on: boolean) {
  soundsOn = on;
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "1" : "0");
  } catch {
    // Storage blocked (private window, partitioned iframe): the switch lasts for this page only
  }
}
