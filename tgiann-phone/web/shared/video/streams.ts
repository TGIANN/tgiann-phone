/* Live MediaStreams of a video call (not serializable, so they live outside
   any store): the local camera feed and one remote feed per participant id.
   Framework free: pages subscribe through useSyncExternalStore(subscribe, get). */

export interface VideoStreamsState {
  local: MediaStream | null;
  remote: Record<string, MediaStream>;
  /** Peers still being negotiated with (spinner on their tile). */
  connecting: string[];
}

export interface VideoStreams {
  get: () => VideoStreamsState;
  subscribe: (fn: () => void) => () => void;
  setLocal: (stream: MediaStream | null) => void;
  setRemote: (id: string, stream: MediaStream | null) => void;
  setConnecting: (id: string, on: boolean) => void;
  clear: () => void;
}

export function createVideoStreams(): VideoStreams {
  let state: VideoStreamsState = { local: null, remote: {}, connecting: [] };
  const listeners = new Set<() => void>();
  const emit = (next: VideoStreamsState) => {
    state = next;
    listeners.forEach((fn) => fn());
  };
  return {
    get: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    setLocal: (stream) => emit({ ...state, local: stream }),
    setRemote: (id, stream) => {
      const remote = { ...state.remote };
      if (stream) remote[id] = stream;
      else delete remote[id];
      emit({ ...state, remote, connecting: state.connecting.filter((n) => n !== id || !stream) });
    },
    setConnecting: (id, on) => {
      const connecting = state.connecting.filter((n) => n !== id);
      if (on) connecting.push(id);
      emit({ ...state, connecting });
    },
    clear: () => emit({ local: null, remote: {}, connecting: [] }),
  };
}
