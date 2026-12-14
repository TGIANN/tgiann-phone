// x-cfx-game-view: CEF swaps the live game texture into this WebGL context (https://forum.cfx.re/t/2270025).

const vertexShaderSrc = `
attribute vec2 a_position;
attribute vec2 a_texcoord;
uniform vec2 u_scale;
uniform vec2 u_offset;
varying vec2 textureCoordinate;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  textureCoordinate = u_offset + a_texcoord * u_scale;
}`;

// Four taps per output pixel: a downscaled preview stays smooth with the NEAREST-filtered game texture
const fragmentShaderSrc = `
precision highp float;
varying highp vec2 textureCoordinate;
uniform sampler2D external_texture;
uniform vec2 u_tap;
void main() {
  vec2 c = textureCoordinate;
  gl_FragColor = 0.25 * (
    texture2D(external_texture, c - u_tap) +
    texture2D(external_texture, c + u_tap) +
    texture2D(external_texture, c + vec2(u_tap.x, -u_tap.y)) +
    texture2D(external_texture, c + vec2(-u_tap.x, u_tap.y)));
}`;

const PREVIEW_FPS = 60;

/** The game resolution: the top NUI window covers the whole screen, a framed phone app page does not. */
function gameSize(): [number, number] {
  let win: Window = window;
  try {
    if (window.top && window.top.innerWidth > 0) win = window.top;
  } catch {
    win = window;
  }
  return [Math.max(1, win.innerWidth), Math.max(1, win.innerHeight)];
}

function makeShader(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  return shader;
}

export interface GameViewOptions {
  /** Draws per second of the rAF loop; 0 = no loop, frames only through render(). */
  fps?: number;
  /** Backing store follows the canvas' displayed pixel size instead of its width/height attributes. */
  fitDisplay?: boolean;
}

export interface GameView {
  destroy: () => void;
  /** Draws one frame right now. */
  render: () => void;
  /** Stops the loop while nothing shows the canvas. */
  setActive: (active: boolean) => void;
  /** Full game resolution at `fps` draws a second (video recording); null goes back to the display-sized preview. */
  setRecording: (fps: number | null) => void;
  /** Runs `read` synchronously against a fresh full resolution frame, then drops back to the preview size. */
  captureFull: <T>(read: () => T) => T;
  /** New preview backing store size in device pixels (no-op while recording at full size). */
  setSize: (width: number, height: number) => void;
}

export function createGameView(canvas: HTMLCanvasElement, options: GameViewOptions = {}): GameView | null {
  const previewFps = options.fps ?? PREVIEW_FPS;
  const gl = canvas.getContext("webgl", {
    antialias: false,
    depth: false,
    stencil: false,
    alpha: false,
    desynchronized: true,
    failIfMajorPerformanceCaveat: false,
    // Photos are cropped out of this canvas via drawImage; without a preserved buffer the read races the compositor and comes back black
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  // Magic hook sequence: makes CEF bind the game texture
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const program = gl.createProgram()!;
  gl.attachShader(program, makeShader(gl, gl.VERTEX_SHADER, vertexShaderSrc));
  gl.attachShader(program, makeShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSrc));
  gl.linkProgram(program);
  gl.useProgram(program);

  const vloc = gl.getAttribLocation(program, "a_position");
  const tloc = gl.getAttribLocation(program, "a_texcoord");
  const scaleLoc = gl.getUniformLocation(program, "u_scale");
  const offsetLoc = gl.getUniformLocation(program, "u_offset");
  const tapLoc = gl.getUniformLocation(program, "u_tap");
  gl.uniform1i(gl.getUniformLocation(program, "external_texture"), 0);

  const vertexBuff = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuff);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(vloc, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(vloc);

  const texBuff = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, texBuff);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(tloc, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(tloc);

  /** Sizes the backing store and crops the game frame to cover it (object-fit: cover, centered). */
  const resize = (w: number, h: number) => {
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    gl.viewport(0, 0, w, h);
    const [gw, gh] = gameSize();
    const gameAspect = gw / gh;
    const aspect = w / h;
    const su = aspect < gameAspect ? aspect / gameAspect : 1;
    const sv = aspect < gameAspect ? 1 : gameAspect / aspect;
    gl.uniform2f(scaleLoc, su, sv);
    gl.uniform2f(offsetLoc, (1 - su) / 2, (1 - sv) / 2);
    // Taps only spread when one output pixel covers more than one game pixel
    gl.uniform2f(tapLoc, (su * gw) / w > 1 ? (su / w) * 0.25 : 0, (sv * gh) / h > 1 ? (sv / h) * 0.25 : 0);
  };

  const fullSize = gameSize;
  const dpr = () => window.devicePixelRatio || 1;
  let displayW = options.fitDisplay && canvas.clientWidth > 0 ? Math.round(canvas.clientWidth * dpr()) : canvas.width;
  let displayH = options.fitDisplay && canvas.clientHeight > 0 ? Math.round(canvas.clientHeight * dpr()) : canvas.height;
  let recordFps: number | null = null;
  let active = true;
  let destroyed = false;
  let frame = 0;
  let last = -Infinity;

  const draw = () => {
    if (!destroyed) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const applySize = () => {
    if (recordFps !== null) resize(...fullSize());
    else resize(displayW, displayH);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const interval = 1000 / (recordFps ?? previewFps);
    const elapsed = now - last;
    if (elapsed < interval - 1) return;
    last = elapsed < interval || elapsed > interval * 2 ? now : now - (elapsed % interval);
    draw();
  };

  const syncLoop = () => {
    const run = !destroyed && (recordFps ?? previewFps) > 0 && active && !document.hidden;
    if (run && !frame) {
      last = -Infinity;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  let observer: ResizeObserver | null = null;
  if (options.fitDisplay) {
    observer = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1].contentRect;
      displayW = Math.max(1, Math.round(box.width * dpr()));
      displayH = Math.max(1, Math.round(box.height * dpr()));
      if (recordFps !== null || destroyed) return;
      resize(displayW, displayH);
      draw();
    });
    observer.observe(canvas);
  }
  document.addEventListener("visibilitychange", syncLoop);

  applySize();
  draw();
  syncLoop();

  return {
    destroy: () => {
      destroyed = true;
      syncLoop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    render: draw,
    setActive: (next) => {
      active = next;
      syncLoop();
    },
    setRecording: (fps) => {
      if (destroyed) return;
      recordFps = fps;
      applySize();
      draw();
      syncLoop();
    },
    captureFull: (read) => {
      const preview = recordFps === null && !destroyed;
      if (preview) resize(...fullSize());
      draw();
      const result = read();
      if (preview) {
        resize(displayW, displayH);
        draw();
      }
      return result;
    },
    setSize: (width, height) => {
      displayW = Math.max(1, Math.round(width));
      displayH = Math.max(1, Math.round(height));
      if (recordFps !== null || destroyed) return;
      resize(displayW, displayH);
      draw();
    },
  };
}
