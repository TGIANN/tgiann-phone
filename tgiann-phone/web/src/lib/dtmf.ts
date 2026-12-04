/** Touch-tone feedback for the in-call keypad: the standard DTMF pair per key,
 *  generated locally with WebAudio (no sound files, no network). */
const TONES: Record<string, [number, number]> = {
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
  "*": [941, 1209],
  "0": [941, 1336],
  "#": [941, 1477],
};

let ctx: AudioContext | null = null;

export function playDtmf(key: string, volume: number, durationMs = 120) {
  const pair = TONES[key];
  if (!pair || volume <= 0) return;
  ctx ??= new AudioContext();
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(Math.min(1, volume) * 0.25, now + 0.01);
  gain.gain.setValueAtTime(Math.min(1, volume) * 0.25, now + durationMs / 1000 - 0.02);
  gain.gain.linearRampToValueAtTime(0, now + durationMs / 1000);
  gain.connect(ctx.destination);
  for (const freq of pair) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  }
}
