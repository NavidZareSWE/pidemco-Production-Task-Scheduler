"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import toast from "react-hot-toast";
import { TOAST_DURATION_MS } from "@/constants/toast";
import type { RowMoveHandler } from "@/types/table";

const GRIP_HOLD_DELAY_MS = 160;
const HOLD_MOVE_TOLERANCE_PX = 8;
const MOUSE_DRAG_THRESHOLD_PX = 4;
const EDGE_SCROLL_ZONE_PX = 56;
const EDGE_SCROLL_STEP_PX = 10;
const HAPTIC_FEEDBACK_MS = 15;

type ElementRefLike = { readonly current: HTMLElement | null };

export type UsePointerReorderOptions<T, Mode extends string = string> = {
  items: readonly T[];
  containerRef: ElementRefLike;
  floatingAnchorRef?: ElementRefLike;
  floatingMode?: Mode;
  getIndexAttr?: (mode: Mode) => string;
  onMove?: RowMoveHandler<T>;
  onSelect?: (item: T) => void;
  onDragStateChange?: (isDragging: boolean) => void;
};

export function usePointerReorder<T, Mode extends string = string>({
  items,
  containerRef,
  floatingAnchorRef,
  floatingMode,
  getIndexAttr,
  onMove,
  onSelect,
  onDragStateChange,
}: UsePointerReorderOptions<T, Mode>) {
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [dragEndIndex, setDragEndIndex] = useState<number | null>(null);
  const [floatingPillTop, setFloatingPillTop] = useState<number | null>(null);

  const cleanupDragRef = useRef<(() => void) | null>(null);
  const suppressNextClickRef = useRef(false);
  const lastPointerTypeRef = useRef<string>("");
  const latestRef = useRef({
    items,
    onSelect,
    onMove,
    getIndexAttr,
    onDragStateChange,
  });

  useEffect(() => {
    latestRef.current = {
      items,
      onSelect,
      onMove,
      getIndexAttr,
      onDragStateChange,
    };
  }, [items, onSelect, onMove, getIndexAttr, onDragStateChange]);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

  const resolveIndexAttr = (mode: Mode): string =>
    latestRef.current.getIndexAttr?.(mode) ?? "data-reorder-index";

  const isNonMousePointer = () =>
    lastPointerTypeRef.current !== "" && lastPointerTypeRef.current !== "mouse";

  const shouldSuppressClick = () => suppressNextClickRef.current;

  const handleItemContextMenu = (event: ReactMouseEvent<HTMLElement>) => {
    if (
      latestRef.current.onMove &&
      (dragStartIndex !== null || isNonMousePointer())
    ) {
      event.preventDefault();
    }
  };

  const handleGripContextMenu = (event: ReactMouseEvent<HTMLElement>) => {
    if (isNonMousePointer()) {
      event.preventDefault();
    }
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    const { items: rows, onMove: moveHandler } = latestRef.current;
    if (
      moveHandler &&
      fromIndex !== toIndex &&
      toIndex >= 0 &&
      toIndex < rows.length
    ) {
      const result = moveHandler(rows[fromIndex], rows[toIndex]);
      if (result && !result.ok) {
        toast.error(result.reason || "Invalid move", {
          duration: TOAST_DURATION_MS.error,
        });
      }
    }
  };

  const findTargetIndex = (
    clientY: number,
    mode: Mode,
    fallback: number,
  ): number => {
    const selector = `[${resolveIndexAttr(mode)}]`;
    const elements = Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>(selector) ?? [],
    );

    if (elements.length === 0) return fallback;

    if (clientY <= elements[0].getBoundingClientRect().top) {
      return 0;
    }

    for (let i = 0; i < elements.length; i++) {
      if (clientY <= elements[i].getBoundingClientRect().bottom) {
        return i;
      }
    }

    return elements.length - 1;
  };

  const startPointerDrag = (
    event: ReactPointerEvent<HTMLElement>,
    index: number,
    mode: Mode,
    fromHandle = false,
  ) => {
    if (!latestRef.current.onMove) return;
    lastPointerTypeRef.current = event.pointerType;

    const isMouse = event.pointerType === "mouse";
    if (isMouse && event.button !== 0) return;

    if (
      !fromHandle &&
      event.target instanceof Element &&
      event.target.closest(
        "button, a, input, select, textarea, [role='button']",
      )
    ) {
      return;
    }

    cleanupDragRef.current?.();

    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    const waitForMouseDrag = isMouse && !fromHandle;
    const holdDelay = isMouse || fromHandle ? 0 : GRIP_HOLD_DELAY_MS;

    let active = false;
    let targetIndex = index;
    let timerId: number | null = null;

    const activate = () => {
      if (active) return;
      active = true;
      suppressNextClickRef.current = true;
      window.getSelection()?.removeAllRanges();
      setDragStartIndex(index);
      setDragEndIndex(index);
      latestRef.current.onDragStateChange?.(true);

      if (floatingMode !== undefined && mode === floatingMode) {
        const anchor = floatingAnchorRef?.current;
        const row = containerRef.current?.querySelector<HTMLElement>(
          `[${resolveIndexAttr(mode)}="${index}"]`,
        );
        if (anchor && row) {
          setFloatingPillTop(
            row.getBoundingClientRect().top -
              anchor.getBoundingClientRect().top,
          );
        }
      } else {
        setFloatingPillTop(null);
      }

      const { items: rows, onSelect: selectHandler } = latestRef.current;
      if (selectHandler && rows[index]) {
        selectHandler(rows[index]);
      }

      if (
        !isMouse &&
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      ) {
        navigator.vibrate(HAPTIC_FEEDBACK_MS);
      }
    };

    const cleanup = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      window.removeEventListener("touchmove", handleTouchMove);
      cleanupDragRef.current = null;
    };

    const handleTouchMove = (touchEvent: TouchEvent) => {
      if (active && touchEvent.cancelable) {
        touchEvent.preventDefault();
      }
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;

      if (!active) {
        const distance = Math.hypot(
          moveEvent.clientX - startX,
          moveEvent.clientY - startY,
        );
        if (waitForMouseDrag) {
          if (distance < MOUSE_DRAG_THRESHOLD_PX) return;
          activate();
        } else {
          if (distance > HOLD_MOVE_TOLERANCE_PX) {
            cleanup();
          }
          return;
        }
      }

      if (moveEvent.clientY < EDGE_SCROLL_ZONE_PX) {
        window.scrollBy({ top: -EDGE_SCROLL_STEP_PX });
      } else if (moveEvent.clientY > window.innerHeight - EDGE_SCROLL_ZONE_PX) {
        window.scrollBy({ top: EDGE_SCROLL_STEP_PX });
      }

      const nextTarget = findTargetIndex(moveEvent.clientY, mode, targetIndex);
      if (nextTarget !== targetIndex) {
        targetIndex = nextTarget;
        setDragEndIndex(nextTarget);
      }
    };

    const handlePointerEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== pointerId) return;

      const wasActive = active;
      const finalTarget = targetIndex;

      cleanup();

      if (wasActive) {
        setDragStartIndex(null);
        setDragEndIndex(null);
        setFloatingPillTop(null);
        latestRef.current.onDragStateChange?.(false);

        if (endEvent.type === "pointerup" && finalTarget !== index) {
          moveItem(index, finalTarget);
        }

        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
    };

    cleanupDragRef.current = cleanup;
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    window.addEventListener("touchmove", handleTouchMove, { passive: false });

    if (waitForMouseDrag) {
      return;
    }

    if (holdDelay === 0) {
      activate();
    } else {
      timerId = window.setTimeout(activate, holdDelay);
    }
  };

  return {
    dragStartIndex,
    dragEndIndex,
    floatingPillTop,
    isDraggingAny: dragStartIndex !== null,
    moveItem,
    startPointerDrag,
    shouldSuppressClick,
    handleItemContextMenu,
    handleGripContextMenu,
  };
}
