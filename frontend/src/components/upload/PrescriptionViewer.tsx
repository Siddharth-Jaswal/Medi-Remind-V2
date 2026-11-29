"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Contrast } from "lucide-react";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;
const PAN_STEP = 32;

export default function PrescriptionViewer({
  src,
  alt = "Uploaded prescription reference",
  maxHeightClass = "max-h-[460px]",
}: {
  src: string;
  alt?: string;
  maxHeightClass?: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, panX: 0, panY: 0 });

  const clampPan = useCallback((nextX: number, nextY: number, targetZoom: number) => {
    if (targetZoom <= 1 || !viewportRef.current) {
      return { x: 0, y: 0 };
    }
    const rect = viewportRef.current.getBoundingClientRect();
    const maxX = ((targetZoom - 1) * rect.width) / 2;
    const maxY = ((targetZoom - 1) * rect.height) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }, []);

  const applyZoom = useCallback(
    (nextZoom: number) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
      setZoom(clamped);
      setPan((prev) => clampPan(prev.x, prev.y, clamped));
    },
    [clampPan]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const endDrag = useCallback(() => {
    activePointerIdRef.current = null;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    window.addEventListener("blur", endDrag);
    return () => window.removeEventListener("blur", endDrag);
  }, [endDrag]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if (activePointerIdRef.current !== null) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    activePointerIdRef.current = e.pointerId;
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    endDrag();
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && zoom === 1 && e.deltaY > 0) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyZoom(zoom + delta);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      applyZoom(zoom + ZOOM_STEP);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      applyZoom(zoom - ZOOM_STEP);
    } else if (e.key === "0") {
      e.preventDefault();
      resetView();
    } else if (e.key.toLowerCase() === "c") {
      e.preventDefault();
      setHighContrast((prev) => !prev);
    } else if (zoom > 1 && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const dx = e.key === "ArrowLeft" ? PAN_STEP : e.key === "ArrowRight" ? -PAN_STEP : 0;
      const dy = e.key === "ArrowUp" ? PAN_STEP : e.key === "ArrowDown" ? -PAN_STEP : 0;
      setPan((prev) => clampPan(prev.x + dx, prev.y + dy, zoom));
    }
  };

  return (
    <div className="space-y-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => applyZoom(zoom - ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out prescription"
            title="Zoom out (-)"
            className="p-1.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40 disabled:cursor-not-allowed border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span
            aria-live="polite"
            className="font-mono text-xs font-semibold text-foreground min-w-[3.25rem] text-center"
          >
            {zoom.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={() => applyZoom(zoom + ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in prescription"
            title="Zoom in (+)"
            className="p-1.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40 disabled:cursor-not-allowed border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset zoom"
              title="Reset view (0)"
              className="p-1.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setHighContrast((prev) => !prev)}
          aria-pressed={highContrast}
          title="Enhance ink contrast (C)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            highContrast
              ? "bg-primary/15 text-primary border-primary/30"
              : "bg-secondary text-secondary-foreground border-border hover:bg-secondary/80"
          }`}
        >
          <Contrast className="w-3.5 h-3.5" />
          <span>Ink</span>
        </button>
      </div>

      {/* Interactive Viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Prescription image inspector. Use plus and minus keys to zoom, arrow keys to pan, 0 to reset, and C to toggle ink contrast."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onWheel={handleWheel}
        onDoubleClick={() => applyZoom(zoom > 1 ? 1 : 2)}
        onKeyDown={handleKeyDown}
        className={`relative rounded-xl overflow-hidden bg-secondary/40 border border-border select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          zoom > 1 ? (isDragging ? "cursor-grabbing touch-none" : "cursor-grab touch-none") : "cursor-zoom-in"
        }`}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            filter: highContrast ? "contrast(1.38) grayscale(0.85) brightness(1.04)" : "none",
            transition: isDragging ? "none" : "transform 160ms cubic-bezier(0.16, 1, 0.3, 1), filter 160ms ease",
          }}
          className={`w-full ${maxHeightClass} object-contain pointer-events-none will-change-transform`}
        />
      </div>

      <p className="text-[11px] text-muted-foreground px-1">
        {zoom > 1
          ? "Drag or use arrow keys to pan · Double-click or press 0 to reset"
          : "Double-click or use + / − to zoom into dosages"}
      </p>
    </div>
  );
}
