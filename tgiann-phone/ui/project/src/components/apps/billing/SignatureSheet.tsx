import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLang } from "@/hooks/useLang";
import { encodeSignature } from "@/lib/signatureData";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton } from "@/components/apps/bank/fields";

const INK = "#000000";
const STROKE = 3;

/** Canvas sized to its box (devicePixelRatio aware); pointer strokes in layout px, also recorded for encoding. */
function useSignaturePad(onInk: () => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef<{ x: number; y: number }[][]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      if (w === 0 || h === 0) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = STROKE;
      ctx.strokeStyle = INK;
      ctx.fillStyle = INK;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Client coords to layout px: the phone frame may be scaled by a transform
  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width ? canvas.offsetWidth / rect.width : 1;
    const sy = rect.height ? canvas.offsetHeight / rect.height : 1;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    last.current = p;
    strokes.current.push([p]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, STROKE / 2, 0, Math.PI * 2);
    ctx.fill();
    onInk();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const from = last.current;
    const ctx = e.currentTarget.getContext("2d");
    if (!from || !ctx) return;
    const p = point(e);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    strokes.current[strokes.current.length - 1]?.push(p);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    last.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const clear = () => {
    strokes.current = [];
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const encode = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.current.length === 0) return null;
    return encodeSignature(strokes.current, canvas.offsetWidth, canvas.offsetHeight);
  };

  return { canvasRef, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }, clear, encode };
}

/** Mounted with the sheet so every open starts from a blank pad. */
function SignatureBody({ onDone, doneLabel }: { onDone: (data: string) => void; doneLabel: string }) {
  const lang = useLang();
  const [inked, setInked] = useState(false);
  const { canvasRef, handlers, clear: clearPad, encode } = useSignaturePad(() => setInked(true));

  const clear = () => {
    clearPad();
    setInked(false);
  };

  const sign = () => {
    if (!inked) return;
    const data = encode();
    if (data) onDone(data);
  };

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <p className="pb-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
        {lang("UI_BILLING_SIGNATURE_HINT")}
      </p>
      <div className="overflow-hidden rounded-[calc(var(--u)*14)] bg-white">
        <canvas ref={canvasRef} {...handlers} className="block aspect-[3/1] w-full cursor-crosshair touch-none" />
      </div>
      <div className="flex gap-[calc(var(--u)*8)] pt-[calc(var(--u)*14)]">
        <button
          type="button"
          disabled={!inked}
          onClick={clear}
          className="h-[calc(var(--u)*42)] flex-1 cursor-pointer rounded-full bg-[#222222] text-[calc(var(--u)*16)] leading-none font-medium text-white transition-[opacity,transform,background-color,translate,scale,rotate] duration-150 hover:bg-[#2c2c2c] active:scale-96 disabled:cursor-default disabled:opacity-50"
        >
          {lang("UI_BILLING_SIGNATURE_CLEAR")}
        </button>
        <GreenButton label={doneLabel} icon={BANK_ICONS.check} disabled={!inked} onPress={sign} className="flex-1 px-[calc(var(--u)*40)]" />
      </div>
    </div>
  );
}

/** Receiver signs before accepting or paying; `onDone` gets the strokes JSON. `doneLabel` names the step that follows. */
export default function SignatureSheet({ open, onClose, onDone, doneLabel }: { open: boolean; onClose: () => void; onDone: (data: string) => void; doneLabel?: string }) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_SIGNATURE_TITLE")} theme="billing" zClass="z-40" draggable={false}>
      <SignatureBody onDone={onDone} doneLabel={doneLabel ?? lang("UI_BILLING_SIGNATURE_DONE")} />
    </Sheet>
  );
}
