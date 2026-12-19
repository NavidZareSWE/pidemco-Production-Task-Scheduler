"use client";

import {
  useRef,
  type Key,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { usePointerReorder } from "@/hooks/usePointerReorder";
import type { RowMoveHandler, TableColumn } from "@/types/table";
import TableDesktopView from "./TableDesktopView";
import TableMobileList from "./TableMobileList";

export type { TableColumn } from "@/types/table";

type DragMode = "mobile" | "table";

type TableProps<T extends object> = {
  data: readonly T[];
  columns: readonly TableColumn<T>[];
  getRowID?: (row: T, index: number) => Key;
  selectedRowId?: Key | null;
  onRowSelect?: (row: T) => void;
  emptyState?: ReactNode;
  footer?: ReactNode;
  tableClassName?: string;
  onRowMove?: RowMoveHandler<T>;
  renderMobileCard?: (row: T, index: number) => ReactNode;
  embedded?: boolean;
};

const getTableRowIndexAttr = (mode: DragMode) =>
  mode === "mobile" ? "data-mobile-row-index" : "data-table-row-index";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const tableWrapperRef = useRef<HTMLDivElement>(null);

  const {
    dragStartIndex,
    dragEndIndex,
    floatingPillTop,
    isDraggingAny,
    moveItem,
    startPointerDrag,
    shouldSuppressClick,
    handleItemContextMenu,
    handleGripContextMenu,
  } = usePointerReorder<T, DragMode>({
    items: data,
    containerRef,
    floatingAnchorRef: tableWrapperRef,
    floatingMode: "table",
    getIndexAttr: getTableRowIndexAttr,
    onMove: onRowMove,
    onSelect: onRowSelect,
  });

  const canReorder = onRowMove !== undefined;

  const handleRowClick = (row: T) => {
    if (shouldSuppressClick()) return;
    onRowSelect?.(row);
  };

  const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLElement>, row: T) => {
    if (
      event.target === event.currentTarget &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      onRowSelect?.(row);
    }
  };

  const getRowCursorClass = (isDragging: boolean) => {
    if (isDragging) return "touch-none select-none cursor-grabbing";
    if (isDraggingAny) return "select-none cursor-grabbing";
    if (canReorder) return "select-none cursor-grab";
    if (onRowSelect) return "cursor-pointer";
    return "";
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
      } ${isDraggingAny ? "select-none cursor-grabbing" : ""}`}
    >
      {/* Stacked card presentation for mobile (<768px) */}
      <TableMobileList
        data={data}
        columns={columns}
        getRowID={getRowID}
        selectedRowId={selectedRowId}
        canReorder={canReorder}
        dragStartIndex={dragStartIndex}
        dragEndIndex={dragEndIndex}
        onRowSelect={onRowSelect}
        onRowClick={handleRowClick}
        onRowKeyDown={handleRowKeyDown}
        onRowContextMenu={handleItemContextMenu}
        onRowPointerDown={(e, index) => startPointerDrag(e, index, "mobile")}
        onMoveRow={moveItem}
        getRowCursorClass={getRowCursorClass}
        renderMobileCard={renderMobileCard}
      />

      {/* Structured table presentation for tablets & desktops (>=768px) */}
      <TableDesktopView
        wrapperRef={tableWrapperRef}
        data={data}
        columns={columns}
        tableClassName={tableClassName}
        getRowID={getRowID}
        selectedRowId={selectedRowId}
        canReorder={canReorder}
        dragStartIndex={dragStartIndex}
        dragEndIndex={dragEndIndex}
        floatingPillTop={floatingPillTop}
        onRowSelect={onRowSelect}
        onRowClick={handleRowClick}
        onRowKeyDown={handleRowKeyDown}
        onRowContextMenu={handleItemContextMenu}
        onGripContextMenu={handleGripContextMenu}
        onRowPointerDown={(e, index) => startPointerDrag(e, index, "table")}
        onGripPointerDown={(e, index) =>
          startPointerDrag(e, index, "table", true)
        }
        onMoveRow={moveItem}
        getRowCursorClass={getRowCursorClass}
      />

      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-[11px] border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5 sm:px-4 sm:py-3">
          {footer || (
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {data.length}
              </span>{" "}
              records
            </p>
          )}
        </div>
      )}
    </div>
  );
}
