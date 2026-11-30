import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TooltipProps, TooltipPlacement } from "../../interface/tooltip.types";

export type { TooltipProps, TooltipPlacement };

const VIEWPORT_PADDING = 12;
const GAP = 8;

export function Tooltip({
  content,
  children,
  placement = "top",
  arrow = true,
  className = "",
  tooltipClassName = "",
  disabled = false,
}: TooltipProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: -9999,
    left: -9999,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let effectivePlacement: TooltipPlacement = placement;

    // Auto-flip if placement doesn't fit in viewport (especially on mobile)
    if (
      effectivePlacement === "right" &&
      triggerRect.right + GAP + tipRect.width > vw - VIEWPORT_PADDING
    ) {
      effectivePlacement =
        triggerRect.left - GAP - tipRect.width >= VIEWPORT_PADDING ? "left" : "bottom";
    } else if (
      effectivePlacement === "left" &&
      triggerRect.left - GAP - tipRect.width < VIEWPORT_PADDING
    ) {
      effectivePlacement =
        triggerRect.right + GAP + tipRect.width <= vw - VIEWPORT_PADDING ? "right" : "bottom";
    } else if (
      effectivePlacement === "top" &&
      triggerRect.top - GAP - tipRect.height < VIEWPORT_PADDING
    ) {
      effectivePlacement = "bottom";
    } else if (
      effectivePlacement === "bottom" &&
      triggerRect.bottom + GAP + tipRect.height > vh - VIEWPORT_PADDING
    ) {
      effectivePlacement = "top";
    }

    let top = 0;
    let left = 0;

    switch (effectivePlacement) {
      case "right":
        top = triggerRect.top + triggerRect.height / 2 - tipRect.height / 2;
        left = triggerRect.right + GAP;
        break;
      case "left":
        top = triggerRect.top + triggerRect.height / 2 - tipRect.height / 2;
        left = triggerRect.left - tipRect.width - GAP;
        break;
      case "bottom":
        top = triggerRect.bottom + GAP;
        left = triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
        break;
      case "top":
      default:
        top = triggerRect.top - tipRect.height - GAP;
        left = triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
        break;
    }

    // Clamp strictly inside viewport
    const maxLeft = Math.max(VIEWPORT_PADDING, vw - tipRect.width - VIEWPORT_PADDING);
    const maxTop = Math.max(VIEWPORT_PADDING, vh - tipRect.height - VIEWPORT_PADDING);
    left = Math.min(Math.max(VIEWPORT_PADDING, left), maxLeft);
    top = Math.min(Math.max(VIEWPORT_PADDING, top), maxTop);

    setCoords({ top, left, ready: true });
  }, [placement]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    updatePosition();
  }, [isOpen, content, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  if (!content || disabled) {
    return <>{children}</>;
  }

  return (
    <div
      ref={triggerRef}
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onFocus={() => setIsOpen(true)}
      onBlur={() => setIsOpen(false)}
      onClick={() => setIsOpen((prev) => !prev)}
    >
      {children}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999,
            }}
            className={[
              "pointer-events-none transition-opacity duration-150",
              coords.ready ? "opacity-100" : "opacity-0",
            ].join(" ")}
          >
            <div
              className={[
                "max-w-[min(20rem,calc(100vw-24px))] break-words rounded-lg bg-slate-900 px-3 py-1.5 text-left text-xs font-normal text-white shadow-xl leading-relaxed",
                arrow ? "ring-1 ring-white/10" : "",
                tooltipClassName,
              ].join(" ")}
            >
              {content}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default Tooltip;
