"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, PenTool, Sparkles } from "lucide-react";

export default function SignaturePad({
  label,
  value,
  onChange,
  subtitle,
  savedSignature,
  onUseSaved,
  height = 150,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const [hasDrawn, setHasDrawn] = useState(false);

  const hasContent = Boolean(value) || hasDrawn;

  // Ajustar resolución Retina / DPR y restaurar imagen existente
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeAndDraw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(height * dpr);

      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#1F1A16";

      if (value) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, rect.width, height);
          ctx.drawImage(img, 0, 0, rect.width, height);
        };
        img.src = value;
      } else {
        ctx.clearRect(0, 0, rect.width, height);
      }
    };

    resizeAndDraw();
  }, [value, height]);

  function getPoint(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const point = getPoint(e);
    lastPointRef.current = point;

    const ctx = canvas.getContext("2d");
    ctx.beginPath();
    ctx.fillStyle = "#1F1A16";
    ctx.arc(point.x, point.y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function handlePointerMove(e) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();

    const point = getPoint(e);
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#1F1A16";

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    lastPointRef.current = point;
    if (!hasDrawn) setHasDrawn(true);
  }

  function handlePointerUp(e) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture?.(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    drawingRef.current = false;
    lastPointRef.current = null;
    if (canvas && onChange) {
      onChange(canvas.toDataURL("image/png"));
    }
  }

  function handleClear() {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    if (onChange) onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">{label}</p>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {savedSignature && !hasContent && (
            <button
              type="button"
              onClick={() => {
                if (onUseSaved) onUseSaved();
                else if (onChange) onChange(savedSignature);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-gold-soft text-gold-dark border border-[#e6cf98] hover:bg-[#f6ead0] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Usar mi firma
            </button>
          )}
          {hasContent && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg text-muted border border-border-warm hover:bg-surface-muted hover:text-ink transition cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="relative rounded-xl border-2 border-dashed border-[#d8cebb] bg-[#fffdf9] overflow-hidden touch-none">
        {!hasContent && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-muted/65 gap-1">
            <PenTool className="w-4 h-4" />
            <span className="text-xs">Firma aquí con el dedo o mouse</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ height: `${height}px` }}
          className="w-full block cursor-crosshair touch-none"
        />
        <div className="pointer-events-none absolute bottom-3 inset-x-5 border-b border-border-warm" />
      </div>
    </div>
  );
}
