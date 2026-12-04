// Website demo build only: every demo shares one origin (demo.tgiann.com), so this demo's keys get a prefix before
// anything reads them. Imported first in main.tsx.

const PREFIX = "tgiann-phone:";
const proto = Storage.prototype;
const original = { getItem: proto.getItem, setItem: proto.setItem, removeItem: proto.removeItem };

if (import.meta.env.MODE === "demo") {
  proto.getItem = function (key) {
    return original.getItem.call(this, PREFIX + key);
  };
  proto.setItem = function (key, value) {
    return original.setItem.call(this, PREFIX + key, value);
  };
  proto.removeItem = function (key) {
    return original.removeItem.call(this, PREFIX + key);
  };
}

/** Forgets everything this demo stored (the other demos on the origin keep theirs). */
export function clearDemoStorage() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => original.removeItem.call(window.localStorage, key));
  } catch {
    // Storage blocked (private window, partitioned iframe): nothing was kept
  }
}
