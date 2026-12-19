"use client";

import {
  useEffect,
  useRef,
  useState,
  type Key,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import toast from "react-hot-toast";
import MaskIcon from "@/components/common/MaskIcon";

const MOBILE_HOLD_DELAY_MS = 500;
const GRIP_HOLD_DELAY_MS = 160;
const HOLD_MOVE_TOLERANCE_PX = 8;
const MOUSE_DRAG_THRESHOLD_PX = 4;
const EDGE_SCROLL_ZONE_PX = 56;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type TableColumnBase<T> = {
  id: string;
  header: ReactNode;
  headerDir?: "ltr" | "rtl";
  cellDir?: "ltr" | "rtl";
  headerClassName?: string;
  cellClassName?: string;
};

export type TableColumn<T> = TableColumnBase<T> &
  (
    | {
        field: keyof T;
        render?: (row: T, index: number) => ReactNode;
      }
    | {
        field?: never;
        render: (row: T, index: number) => ReactNode;
      }
  );

type TableProps<T extends object> = {
  data: readonly T[];
  columns: readonly TableColumn<T>[];
  getRowID?: (row: T, index: number) => Key;
  selectedRowId?: Key | null;
  onRowSelect?: (row: T) => void;
  emptyState?: ReactNode;
  footer?: ReactNode;
  tableClassName?: string;
  onRowMove?: (source: T, target: T) => { ok: boolean; reason?: string } | void;
  renderMobileCard?: (row: T, index: number) => ReactNode;
  embedded?: boolean;
};

type DragMode = "mobile" | "table";

export default function Table<T extends object>({
  data,
  columns,
  getRowID,
  selectedRowId,
  onRowSelect,
  emptyState,
  footer,
  tableClassName = "w-full",
  onRowMove,
  renderMobileCard,
  embedded = false,
}: TableProps<T>) {
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [dragEndIndex, setDragEndIndex] = useState<number | null>(null);
  const [tablePillTop, setTablePillTop] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const tableWrapperRef = useRef<HTMLDivElement>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const suppressNextClickRef = useRef(false);
  const lastPointerTypeRef = useRef<string>("");
  const latestRef = useRef({ data, onRowSelect, onRowMove });

  useEffect(() => {
    latestRef.current = { data, onRowSelect, onRowMove };
  }, [data, onRowSelect, onRowMove]);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

  const moveRow = (fromIndex: number, toIndex: number) => {
    const { data: rows, onRowMove: moveHandler } = latestRef.current;
    if (
      moveHandler &&
      fromIndex !== toIndex &&
      toIndex >= 0 &&
      toIndex < rows.length
    ) {
      const result = moveHandler(rows[fromIndex], rows[toIndex]);
      if (result && !result.ok) {
        toast.error(result.reason || "Invalid move", { duration: 6000 });
      }
    }
  };

  const findTargetIndex = (
    clientY: number,
    mode: DragMode,
    fallback: number,
  ): number => {
    const selector =
      mode === "mobile" ? "[data-mobile-row-index]" : "[data-table-row-index]";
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
    mode: DragMode,
    fromHandle = false,
  ) => {
    if (!onRowMove) return;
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
    const holdDelay = isMouse
      ? 0
      : fromHandle
        ? GRIP_HOLD_DELAY_MS
        : MOBILE_HOLD_DELAY_MS;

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

      if (mode === "table") {
        const wrapper = tableWrapperRef.current;
        const row = containerRef.current?.querySelector<HTMLElement>(
          `[data-table-row-index="${index}"]`,
        );
        if (wrapper && row) {
          setTablePillTop(
            row.getBoundingClientRect().top -
              wrapper.getBoundingClientRect().top,
          );
        }
      } else {
        setTablePillTop(null);
      }

      const { data: rows, onRowSelect: selectHandler } = latestRef.current;
      if (selectHandler && rows[index]) {
        selectHandler(rows[index]);
      }

      if (
        !isMouse &&
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      ) {
        navigator.vibrate(15);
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
        window.scrollBy({ top: -10 });
      } else if (moveEvent.clientY > window.innerHeight - EDGE_SCROLL_ZONE_PX) {
        window.scrollBy({ top: 10 });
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
        setTablePillTop(null);

        if (endEvent.type === "pointerup" && finalTarget !== index) {
          moveRow(index, finalTarget);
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

  if (data.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-16 ${
          embedded
            ? ""
            : "rounded-xl border border-dashed border-slate-200/80 bg-white shadow-xs"
        }`}
      >
        {emptyState !== undefined && emptyState !== null ? (
          emptyState
        ) : (
          <>
            <h3 className="text-sm font-semibold text-slate-900">
              No data available
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              There are currently no records to display.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full ${
        embedded
          ? ""
          : "rounded-xl border border-slate-200/80 bg-white shadow-xs"
      } ${dragStartIndex !== null ? "select-none cursor-grabbing" : ""}`}
    >
      {/* Stacked card presentation for mobile (<768px) */}
      <div className="divide-y divide-slate-200/80 md:hidden">
        {data.map((el, index) => {
          const rowId = getRowID !== undefined ? getRowID(el, index) : index;
          const isSelected =
            selectedRowId !== undefined &&
            selectedRowId !== null &&
            rowId === selectedRowId;
          const isDragging = dragStartIndex === index;
          const isOver =
            dragStartIndex !== null &&
            dragEndIndex === index &&
            dragStartIndex !== index;

          const cardHighlight = isDragging
            ? "z-10 bg-brand-100/90 shadow-md ring-2 ring-inset ring-brand-500"
            : isOver
              ? dragStartIndex < index
                ? "bg-brand-50/90 border-b-2 border-b-brand-600"
                : "bg-brand-50/90 border-t-2 border-t-brand-600"
              : isSelected
                ? "bg-brand-50/85 shadow-[inset_3px_0_0_0_var(--color-brand-500)]"
                : "bg-white hover:bg-slate-50/80";

          return (
            <article
              key={rowId}
              data-mobile-row-index={index}
              tabIndex={onRowSelect ? 0 : undefined}
              aria-current={onRowSelect && isSelected ? "true" : undefined}
              onPointerDown={(e) => startPointerDrag(e, index, "mobile")}
              onContextMenu={(e) => {
                if (
                  onRowMove &&
                  (dragStartIndex !== null ||
                    (lastPointerTypeRef.current !== "" &&
                      lastPointerTypeRef.current !== "mouse"))
                ) {
                  e.preventDefault();
                }
              }}
              onClick={
                onRowSelect
                  ? () => {
                      if (suppressNextClickRef.current) return;
                      onRowSelect(el);
                    }
                  : undefined
              }
              onKeyDown={
                onRowSelect
                  ? (e) => {
                      if (
                        e.target === e.currentTarget &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        onRowSelect(el);
                      }
                    }
                  : undefined
              }
              style={{
                WebkitTouchCallout: onRowMove ? "none" : undefined,
              }}
              className={`relative flex items-stretch gap-2.5 p-2.5 transition-colors duration-150 first:rounded-t-[11px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:gap-3 sm:p-3 ${
                isDragging
                  ? "touch-none select-none cursor-grabbing"
                  : dragStartIndex !== null
                    ? "select-none cursor-grabbing"
                    : onRowMove
                      ? "select-none cursor-grab"
                      : onRowSelect
                        ? "cursor-pointer"
                        : ""
              } ${cardHighlight}`}
            >
              {isDragging && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-3 z-20 inline-flex -translate-y-1/2 items-center gap-1 rounded-md bg-brand-600 px-2 py-1 text-[11px] font-semibold leading-none tracking-wide text-white shadow-sm ring-2 ring-white"
                >
                  <MaskIcon src="/icons/move.svg" className="h-3 w-3" />
                  Moving
                </span>
              )}

              {onRowMove !== undefined && (
                <div
                  className="flex shrink-0 flex-col justify-center gap-1.5"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveRow(index, index - 1)}
                    aria-label="Move row up"
                    title="Move up"
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 sm:h-12 sm:w-12"
                  >
                    <MaskIcon
                      src="/icons/chevron-up.svg"
                      className="h-4 w-4 sm:h-4.5 sm:w-4.5"
                    />
                  </button>

                  <button
                    type="button"
                    disabled={index === data.length - 1}
                    onClick={() => moveRow(index, index + 1)}
                    aria-label="Move row down"
                    title="Move down"
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 sm:h-12 sm:w-12"
                  >
                    <MaskIcon
                      src="/icons/chevron-down.svg"
                      className="h-4 w-4 sm:h-4.5 sm:w-4.5"
                    />
                  </button>
                </div>
              )}

              <div className="min-w-0 flex-1">
                {renderMobileCard ? (
                  renderMobileCard(el, index)
                ) : (
                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {columns.map((column) => (
                      <div
                        key={column.id}
                        className="flex flex-col gap-0.5 text-sm"
                      >
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          {column.header}
                        </dt>
                        <dd className="text-slate-800">
                          {column.render
                            ? column.render(el, index)
                            : column.field !== undefined
                              ? (el[column.field] as ReactNode)
                              : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Structured table presentation for tablets & desktops (>=768px) */}
      <div ref={tableWrapperRef} className="relative hidden w-full md:block">
        <div className="w-full overflow-x-auto overscroll-x-contain rounded-t-[11px]">
          <table
            className={`${tableClassName} divide-y divide-slate-200 text-sm`}
          >
            <thead className="bg-slate-50">
              <tr>
                {onRowMove !== undefined && (
                  <th
                    scope="col"
                    aria-label="Reorder"
                    className="w-20 whitespace-nowrap px-2 py-3 text-left text-xs font-semibold tracking-wide text-slate-600 lg:w-24 lg:px-2.5 xl:px-3"
                  >
                    Order
                  </th>
                )}
                {columns.map((column) => (
                  <th
                    key={column.id}
                    scope="col"
                    dir={column.headerDir}
                    className={`whitespace-nowrap px-2 py-3 text-left text-xs font-semibold tracking-wide text-slate-600 lg:px-2.5 xl:px-3 ${column.headerClassName || ""}`}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {data.map((el, index) => {
                const rowId =
                  getRowID !== undefined ? getRowID(el, index) : index;
                const isSelected =
                  selectedRowId !== undefined &&
                  selectedRowId !== null &&
                  rowId === selectedRowId;
                const isDragging = dragStartIndex === index;
                const isOver =
                  dragStartIndex !== null &&
                  dragEndIndex === index &&
                  dragStartIndex !== index;

                const rowHighlight = isDragging
                  ? "bg-brand-100 ring-2 ring-inset ring-brand-500 [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-brand-600)]"
                  : isOver
                    ? dragStartIndex < index
                      ? "bg-brand-50/90 [&>td]:border-b-2 [&>td]:border-brand-600"
                      : "bg-brand-50/90 [&>td]:border-t-2 [&>td]:border-brand-600"
                    : isSelected
                      ? "bg-brand-100/75 hover:bg-brand-100 [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-brand-500)]"
                      : "hover:bg-slate-200/75 hover:[&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-slate-400)]";

                return (
                  <tr
                    key={rowId}
                    data-table-row-index={index}
                    tabIndex={onRowSelect ? 0 : undefined}
                    aria-selected={onRowSelect ? isSelected : undefined}
                    onPointerDown={(e) => startPointerDrag(e, index, "table")}
                    onContextMenu={(e) => {
                      if (
                        onRowMove &&
                        (dragStartIndex !== null ||
                          (lastPointerTypeRef.current !== "" &&
                            lastPointerTypeRef.current !== "mouse"))
                      ) {
                        e.preventDefault();
                      }
                    }}
                    onClick={
                      onRowSelect
                        ? () => {
                            if (suppressNextClickRef.current) return;
                            onRowSelect(el);
                          }
                        : undefined
                    }
                    onKeyDown={
                      onRowSelect
                        ? (e) => {
                            if (
                              e.target === e.currentTarget &&
                              (e.key === "Enter" || e.key === " ")
                            ) {
                              e.preventDefault();
                              onRowSelect(el);
                            }
                          }
                        : undefined
                    }
                    style={{
                      WebkitTouchCallout: onRowMove ? "none" : undefined,
                    }}
                    className={`transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 ${
                      isDragging
                        ? "touch-none select-none cursor-grabbing"
                        : dragStartIndex !== null
                          ? "select-none cursor-grabbing"
                          : onRowMove
                            ? "select-none cursor-grab"
                            : onRowSelect
                              ? "cursor-pointer"
                              : ""
                    } ${rowHighlight}`}
                  >
                    {onRowMove !== undefined && (
                      <td className="w-20 px-2 py-2 lg:w-24 lg:px-2.5 lg:py-2.5 xl:px-3">
                        <div
                          className="flex items-stretch gap-1 lg:gap-1.5"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              startPointerDrag(e, index, "table", true);
                            }}
                            onContextMenu={(e) => {
                              if (
                                lastPointerTypeRef.current !== "" &&
                                lastPointerTypeRef.current !== "mouse"
                              ) {
                                e.preventDefault();
                              }
                            }}
                            aria-label="Hold and drag to reorder"
                            title="Hold and drag to reorder"
                            className={`inline-flex w-8 shrink-0 touch-none select-none items-center justify-center rounded-lg border shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 lg:w-9 xl:w-8 ${
                              isDragging
                                ? "cursor-grabbing border-brand-500 bg-brand-100 text-brand-700"
                                : "cursor-grab border-slate-300 bg-slate-50 text-slate-700 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:cursor-grabbing"
                            }`}
                          >
                            <MaskIcon
                              src="/icons/grip.svg"
                              className="h-4 w-4"
                            />
                          </button>

                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveRow(index, index - 1)}
                              aria-label="Move row up"
                              title="Move up"
                              className="inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 lg:w-9 xl:h-6 xl:w-8"
                            >
                              <MaskIcon
                                src="/icons/chevron-up.svg"
                                className="h-3.5 w-3.5"
                              />
                            </button>

                            <button
                              type="button"
                              disabled={index === data.length - 1}
                              onClick={() => moveRow(index, index + 1)}
                              aria-label="Move row down"
                              title="Move down"
                              className="inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 lg:w-9 xl:h-6 xl:w-8"
                            >
                              <MaskIcon
                                src="/icons/chevron-down.svg"
                                className="h-3.5 w-3.5"
                              />
                            </button>
                          </div>
                        </div>
                      </td>
                    )}

                    {columns.map((column) => (
                      <td
                        key={column.id}
                        dir={column.cellDir}
                        className={`whitespace-nowrap px-2 py-2.5 text-sm text-slate-800 lg:px-2.5 xl:px-3 xl:py-3 ${column.cellClassName || ""}`}
                      >
                        {column.render
                          ? column.render(el, index)
                          : column.field !== undefined
                            ? (el[column.field] as ReactNode)
                            : null}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {dragStartIndex !== null && tablePillTop !== null && (
          <span
            aria-hidden="true"
            style={{ top: tablePillTop }}
            className="pointer-events-none absolute right-3 z-20 inline-flex -translate-y-1/2 items-center gap-1 rounded-md bg-brand-600 px-2 py-1 text-[11px] font-semibold leading-none tracking-wide text-white shadow-sm ring-2 ring-white"
          >
            <MaskIcon src="/icons/move.svg" className="h-3 w-3" />
            Moving
          </span>
        )}
      </div>

      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-[11px] border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5 sm:px-4 sm:py-3">
          {footer || (
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">{data.length}</span>{" "}
              records
            </p>
          )}
        </div>
      )}
    </div>
  );
}
