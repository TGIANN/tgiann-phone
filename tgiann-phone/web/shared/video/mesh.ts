import { createGameView, type GameView } from "./gameView";
import type { VideoStreams } from "./streams";

/* Video call transport shared by every phone page. The game view is drawn
   into an offscreen canvas, captured as a MediaStream and sent to every other
   participant over its own RTCPeerConnection (mesh). A connection lives while
   EITHER side has a camera on: one video transceiver per peer carries our
   track when we stream (sendrecv) and only receives when we do not
   (recvonly), so turning our camera off never drops theirs. Signaling and ICE
   servers come from tgiann-phone-lib through the page's own NUI callbacks.
   Negotiation follows the "perfect negotiation" pattern: the smaller id opens
   the connection and is the polite side. */

export type VideoSignalType = "offer" | "answer" | "ice";

export interface VideoSignal {
  from: string;
  type: VideoSignalType;
  payload: unknown;
}

export interface VideoQuality {
  width: number;
  height: number;
  fps: number;
  maxBitrate: number;
}

/** Another joined participant and whether their camera is on. */
export interface VideoPeerWant {
  id: string;
  video: boolean;
}

/** Paints over the outgoing frame (face effects); render returns nothing, the 2D context holds the result. */
export interface VideoEffects {
  active: () => boolean;
  render: (ctx: CanvasRenderingContext2D, frame: HTMLCanvasElement, now: number) => void;
  reset: () => void;
}

export interface VideoMeshOptions {
  streams: VideoStreams;
  /** This page's participant id. */
  me: () => string;
  quality: () => VideoQuality;
  /** Our camera is on (answers carry it). */
  localOn: () => boolean;
  /** The call is still up (async peer creation checks it). */
  live: () => boolean;
  send: (to: string, type: VideoSignalType, payload: unknown) => void;
  /** null = no servers (the page tells the player why). */
  iceServers: () => Promise<RTCIceServer[] | null>;
  /** Browser dev: a moving test pattern instead of the game view. */
  devPattern?: boolean;
  effects?: VideoEffects;
  log?: (msg: string) => void;
}

interface Peer {
  id: string;
  pc: RTCPeerConnection;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
  pendingIce: RTCIceCandidateInit[];
  restartTimer: number | null;
}

export interface VideoMesh {
  onSignal: (signal: VideoSignal) => Promise<void>;
  /** Fetches the ICE servers once; false = none. */
  ensureIce: () => Promise<boolean>;
  /** Starts capturing the game view; null when the game view is not available. */
  openLocal: () => MediaStream | null;
  closeLocal: () => void;
  /** Puts our camera on (or takes it off) every open connection. */
  attachAll: (on: boolean) => void;
  /** A connection per participant while either side streams; gone ones close. */
  sync: (others: VideoPeerWant[]) => void;
  /** Everything down. */
  teardown: () => void;
  busy: () => boolean;
}

/** A dropped ICE connection gets this long to recover before a fresh offer. */
const RECONNECT_GRACE_MS = 4000;

const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Browser dev: a moving test pattern stands in for the game view. */
function drawDevPattern(target: HTMLCanvasElement): () => void {
  const ctx = target.getContext("2d");
  let frame = 0;
  const draw = () => {
    if (!ctx) return;
    const t = Date.now() / 1000;
    const g = ctx.createLinearGradient(0, 0, target.width, target.height);
    g.addColorStop(0, `hsl(${(t * 30) % 360} 60% 45%)`);
    g.addColorStop(1, `hsl(${(t * 30 + 120) % 360} 60% 35%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.fillStyle = "white";
    ctx.font = `${Math.round(target.height / 8)}px sans-serif`;
    ctx.fillText(new Date().toLocaleTimeString(), 20, target.height / 2);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

export function createVideoMesh(opts: VideoMeshOptions): VideoMesh {
  const { streams } = opts;
  const log = (msg: string) => opts.log?.(`video: ${msg}`);
  const peers = new Map<string, Peer>();
  let iceServers: RTCIceServer[] = [];
  let localStream: MediaStream | null = null;
  let gameView: GameView | null = null;
  let stopPattern: (() => void) | null = null;
  let composite: number | null = null;

  const localTrack = (): MediaStreamTrack | null => localStream?.getVideoTracks()[0] ?? null;

  async function ensureIce(): Promise<boolean> {
    const servers = await opts.iceServers();
    if (!servers) return false;
    iceServers = servers;
    return true;
  }

  function openLocal(): MediaStream | null {
    if (localStream) return localStream;
    const q = opts.quality();
    const canvas = document.createElement("canvas");
    canvas.width = q.width;
    canvas.height = q.height;
    if (opts.devPattern) stopPattern = drawDevPattern(canvas);
    else {
      gameView = createGameView(canvas, { fps: 0 });
      if (!gameView) return null;
    }
    // The outgoing picture is the game frame with the effects painted on
    const out = document.createElement("canvas");
    out.width = q.width;
    out.height = q.height;
    const ctx = out.getContext("2d");
    const view = gameView;
    const effects = opts.effects;
    effects?.reset();
    // captureStream only samples q.fps frames a second; painting faster is wasted main-thread work
    const frameMs = 1000 / q.fps;
    let lastPaint = 0;
    const paint = (now: number) => {
      composite = requestAnimationFrame(paint);
      if (!ctx || now - lastPaint < frameMs - 1) return;
      lastPaint = now;
      view?.render();
      if (effects?.active()) effects.render(ctx, canvas, now);
      else ctx.drawImage(canvas, 0, 0, out.width, out.height);
    };
    composite = requestAnimationFrame(paint);
    const stream = out.captureStream(q.fps);
    const [track] = stream.getVideoTracks();
    if (track && "contentHint" in track) track.contentHint = "motion";
    localStream = stream;
    streams.setLocal(stream);
    return stream;
  }

  function closeLocal() {
    localStream?.getTracks().forEach((t) => t.stop());
    localStream = null;
    streams.setLocal(null);
    gameView?.destroy();
    gameView = null;
    stopPattern?.();
    stopPattern = null;
    if (composite !== null) cancelAnimationFrame(composite);
    composite = null;
  }

  async function applyBitrate(sender: RTCRtpSender) {
    const q = opts.quality();
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
    params.encodings[0].maxBitrate = q.maxBitrate;
    params.encodings[0].maxFramerate = q.fps;
    await sender.setParameters(params).catch(() => {});
  }

  /** The one video transceiver of a connection (created by the opener, mirrored on the answerer). */
  const videoTransceiver = (pc: RTCPeerConnection) => pc.getTransceivers().find((t) => t.receiver.track.kind === "video");

  /** Puts our camera on (or takes it off) the connection; renegotiation follows from the direction change. */
  async function attachLocal(pc: RTCPeerConnection, on: boolean) {
    const tr = videoTransceiver(pc);
    const closed = () => pc.connectionState === "closed";
    if (!tr || closed()) return;
    const track = on ? localTrack() : null;
    await tr.sender.replaceTrack(track).catch(() => {});
    // The connection may have been closed while the track swapped (camera off with nobody else streaming)
    if (closed()) return;
    try {
      tr.direction = track ? "sendrecv" : "recvonly";
    } catch {
      return;
    }
    if (track) void applyBitrate(tr.sender);
  }

  function closePeer(id: string) {
    const peer = peers.get(id);
    if (!peer) return;
    if (peer.restartTimer !== null) window.clearTimeout(peer.restartTimer);
    peer.pc.onnegotiationneeded = null;
    peer.pc.onicecandidate = null;
    peer.pc.ontrack = null;
    peer.pc.oniceconnectionstatechange = null;
    peer.pc.close();
    peers.delete(id);
    streams.setRemote(id, null);
    streams.setConnecting(id, false);
  }

  /** New connection to a participant. `opener` adds the transceiver; an answerer gets it from the offer. */
  function createPeer(id: string, opener: boolean): Peer {
    const pc = new RTCPeerConnection({ iceServers });
    const peer: Peer = { id, pc, polite: opts.me() < id, makingOffer: false, ignoreOffer: false, pendingIce: [], restartTimer: null };
    peers.set(id, peer);
    streams.setConnecting(id, true);

    if (opener) {
      const track = localTrack();
      const tr = pc.addTransceiver("video", { direction: track ? "sendrecv" : "recvonly" });
      if (track) {
        void tr.sender.replaceTrack(track);
        void applyBitrate(tr.sender);
      }
    }

    pc.onnegotiationneeded = async () => {
      try {
        peer.makingOffer = true;
        const offer = await pc.createOffer();
        if (pc.signalingState !== "stable") return;
        await pc.setLocalDescription(offer);
        opts.send(id, "offer", pc.localDescription?.toJSON());
      } catch (err) {
        log(`offer failed: ${errText(err)}`);
      } finally {
        peer.makingOffer = false;
      }
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) opts.send(id, "ice", e.candidate.toJSON());
    };
    pc.ontrack = (e) => {
      streams.setRemote(id, e.streams[0] ?? new MediaStream([e.track]));
    };
    pc.oniceconnectionstatechange = () => {
      const s = pc.iceConnectionState;
      if (s === "connected" || s === "completed") {
        if (peer.restartTimer !== null) window.clearTimeout(peer.restartTimer);
        peer.restartTimer = null;
        streams.setConnecting(id, false);
        return;
      }
      if (s === "failed") {
        pc.restartIce();
        return;
      }
      if (s === "disconnected" && peer.restartTimer === null) {
        streams.setConnecting(id, true);
        peer.restartTimer = window.setTimeout(() => {
          peer.restartTimer = null;
          if (peers.get(id) === peer && pc.iceConnectionState !== "connected") pc.restartIce();
        }, RECONNECT_GRACE_MS);
      }
    };
    return peer;
  }

  async function onSignal(signal: VideoSignal) {
    let peer = peers.get(signal.from);
    if (!peer) {
      if (signal.type !== "offer") return;
      if (iceServers.length === 0 && !(await ensureIce())) return;
      peer = createPeer(signal.from, false);
    }
    const { pc } = peer;
    try {
      if (signal.type === "offer" || signal.type === "answer") {
        const description = signal.payload as RTCSessionDescriptionInit;
        const collision = signal.type === "offer" && (peer.makingOffer || pc.signalingState !== "stable");
        peer.ignoreOffer = !peer.polite && collision;
        if (peer.ignoreOffer) return;
        await pc.setRemoteDescription(description);
        for (const c of peer.pendingIce) await pc.addIceCandidate(c).catch(() => {});
        peer.pendingIce = [];
        if (signal.type === "offer") {
          // Our camera rides the transceiver the offer brought
          await attachLocal(pc, opts.localOn());
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          opts.send(signal.from, "answer", pc.localDescription?.toJSON());
        }
      } else {
        const candidate = signal.payload as RTCIceCandidateInit;
        if (!pc.remoteDescription) {
          peer.pendingIce.push(candidate);
          return;
        }
        const current = peer;
        await pc.addIceCandidate(candidate).catch((err) => {
          if (!current.ignoreOffer) throw err;
        });
      }
    } catch (err) {
      log(`signal ${signal.type} from ${signal.from} failed: ${errText(err)}`);
    }
  }

  function sync(others: VideoPeerWant[]) {
    const mine = opts.localOn();
    const me = opts.me();
    const wanted = new Map<string, boolean>();
    for (const p of others) {
      if (p.id !== me && (p.video || mine)) wanted.set(p.id, p.video);
    }
    for (const id of [...peers.keys()]) {
      if (!wanted.has(id)) closePeer(id);
    }
    for (const [id, theirVideo] of wanted) {
      // Their camera went off: the track stays silent, drop the picture
      if (!theirVideo) streams.setRemote(id, null);
      // The smaller id opens the connection, the other one answers (no glare on creation)
      if (peers.has(id) || !(me < id)) continue;
      if (iceServers.length > 0) {
        createPeer(id, true);
        continue;
      }
      void ensureIce().then((ok) => {
        if (ok && !peers.has(id) && opts.live()) createPeer(id, true);
      });
    }
  }

  function teardown() {
    for (const id of [...peers.keys()]) closePeer(id);
    closeLocal();
    streams.clear();
  }

  return {
    onSignal,
    ensureIce,
    openLocal,
    closeLocal,
    attachAll: (on) => {
      for (const peer of peers.values()) void attachLocal(peer.pc, on);
    },
    sync,
    teardown,
    busy: () => peers.size > 0 || localStream !== null,
  };
}
