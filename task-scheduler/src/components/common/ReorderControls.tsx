"use client";

import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import MaskIcon from "@/components/common/MaskIcon";
import { ICONS } from "@/constants/icons";

const MOBILE_STEP_BUTTON_CLASS =
  "inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 sm:h-12 sm:w-12";

const COMPACT_STEP_BUTTON_CLASS =
  "inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 lg:w-9 xl:h-6 xl:w-8";

export type ReorderControlsProps = {
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  variant?: "mobile" | "table";
  isDragging?: boolean;
  onGripPointerDown?: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onGripContextMenu?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
};

export function MovingIndicator({ top }: { top?: number }) {
  return (
    <span
      aria-hidden="true"
      style={top !== undefined ? { top } : undefined}
      className={`pointer-events-none absolute right-3 z-20 inline-flex -translate-y-1/2 items-center gap-1 rounded-md bg-brand-600 px-2 py-1 text-[11px] font-semibold leading-none tracking-wide text-white shadow-sm ring-2 ring-white ${
        top === undefined ? "top-0" : ""
      }`}
    >
      <MaskIcon src={ICONS.move} className="h-3 w-3" />
      Moving
    </span>
  );
}

export default function ReorderControls({
  index,
  total,
  onMoveUp,
  onMoveDown,
  variant = "table",
  isDragging = false,
  onGripPointerDown,
  onGripContextMenu,
}: ReorderControlsProps) {
  if (variant === "mobile") {
    return (
      <div
        className="flex shrink-0 flex-col justify-center gap-1.5"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveUp}
          aria-label="Move row up"
          title="Move up"
          className={MOBILE_STEP_BUTTON_CLASS}
        >
          <MaskIcon
            src={ICONS.chevronUp}
            className="h-4 w-4 sm:h-4.5 sm:w-4.5"
          />
        </button>

        <button
          type="button"
          disabled={index === total - 1}
          onClick={onMoveDown}
          aria-label="Move row down"
          title="Move down"
          className={MOBILE_STEP_BUTTON_CLASS}
        >
          <MaskIcon
            src={ICONS.chevronDown}
            className="h-4 w-4 sm:h-4.5 sm:w-4.5"
          />
        </button>
      </div>
    );
  }

  return (
    <div
      className="flex items-stretch gap-1 lg:gap-1.5"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {onGripPointerDown && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onGripPointerDown(e);
          }}
          onContextMenu={onGripContextMenu}
          aria-label="Hold and drag to reorder"
          title="Hold and drag to reorder"
          className={`inline-flex w-8 shrink-0 touch-none select-none items-center justify-center rounded-lg border shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 lg:w-9 xl:w-8 ${
            isDragging
              ? "cursor-grabbing border-brand-500 bg-brand-100 text-brand-700"
              : "cursor-grab border-slate-300 bg-slate-50 text-slate-700 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:cursor-grabbing"
          }`}
        >
          <MaskIcon src={ICONS.grip} className="h-4 w-4" />
        </button>
      )}

      <div className="flex flex-col gap-1">
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveUp}
          aria-label="Move row up"
          title="Move up"
          className={COMPACT_STEP_BUTTON_CLASS}
        >
          <MaskIcon src={ICONS.chevronUp} className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          disabled={index === total - 1}
          onClick={onMoveDown}
          aria-label="Move row down"
          title="Move down"
          className={COMPACT_STEP_BUTTON_CLASS}
        >
          <MaskIcon src={ICONS.chevronDown} className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
