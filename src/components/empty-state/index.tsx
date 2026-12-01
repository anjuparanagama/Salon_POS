import type { ReactNode } from "react";

export type EmptyStateProps = {
  /** Heading text shown below the illustration */
  title?: string;
  /** Optional supporting description */
  description?: ReactNode;
  /** Optional action element rendered below the description */
  action?: ReactNode;
  /**
   * "card": dashed bordered container (default, for full-section empty states).
   * "inline": bare centered layout (ideal inside table cells or grids).
   */
  variant?: "card" | "inline";
  /** Spacing and image size preset */
  size?: "sm" | "md";
  /** Additional CSS classes */
  className?: string;
  /** Accessible alt text for the empty-state image */
  imageAlt?: string;
};

const NODATA_IMAGE_SRC = "/functional/nodata.png";

/**
 * Reusable empty-state component displaying the standard no-data illustration
 * for tables, lists, and search results.
 */
export function EmptyState({
  title = "No data available",
  description,
  action,
  variant = "card",
  size = "md",
  className = "",
  imageAlt,
}: EmptyStateProps) {
  const isSmall = size === "sm";

  const containerBase =
    variant === "card"
      ? `flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-center ${
          isSmall ? "p-6 sm:p-8" : "p-10 sm:p-12"
        }`
      : `flex flex-col items-center justify-center text-center ${
          isSmall ? "py-6 px-4" : "py-8 px-4"
        }`;

  return (
    <div className={`${containerBase} ${className}`.trim()}>
      <img
        src={NODATA_IMAGE_SRC}
        alt={imageAlt ?? title}
        draggable={false}
        className={`object-contain select-none ${
          isSmall ? "h-16 w-auto" : "h-24 w-auto"
        }`}
      />
      {title && (
        <h3
          className={`font-semibold text-slate-800 ${
            isSmall ? "mt-2.5 text-xs" : "mt-3 text-sm"
          }`}
        >
          {title}
        </h3>
      )}
      {description && (
        <p
          className={`max-w-sm text-slate-500 ${
            isSmall ? "mt-0.5 text-[11px]" : "mt-1 text-xs"
          }`}
        >
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
