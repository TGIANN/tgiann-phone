/* Voice activity while a memo records: Lua reports "someone in range is
   talking" on every change, the waveform samples it at its own cadence. */

let talking = false;
const listeners = new Set<(talking: boolean) => void>();

export function setVoiceTalking(value: boolean) {
  talking = value;
  listeners.forEach((fn) => fn(value));
}

export function isVoiceTalking() {
  return talking;
}

export function subscribeVoiceTalking(fn: (talking: boolean) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
