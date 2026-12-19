"use client";

import type {
  Key,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import ReorderControls, {
  MovingIndicator,
} from "@/components/common/ReorderControls";
import type { TableColumn } from "@/types/table";

type TableDesktopViewProps<T extends object> = {
  wrapperRef: RefObject<HTMLDivElement | null>;
  data: readonly T[];
  columns: readonly TableColumn<T>[];
  tableClassName: string;
  getRowID?: (row: T, index: number) => Key;
  selectedRowId?: Key | null;
  canReorder: boolean;
  dragStartIndex: number | null;
  dragEndIndex: number | null;
  floatingPillTop: number | null;
  onRowSelect?: (row: T) => void;
  onRowClick: (row: T) => void;
  onRowKeyDown: (event: ReactKeyboardEvent<HTMLElement>, row: T) => void;
  onRowContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  onGripContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  onRowPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    index: number,
  ) => void;
  onGripPointerDown: (
    event: ReactPointerEvent<HTMLButtonElement>,
    index: number,
  ) => void;
  onMoveRow: (fromIndex: number, toIndex: number) => void;
  getRowCursorClass: (isDragging: boolean) => string;
};

export default function TableDesktopView<T extends object>({
  wrapperRef,
  data,
  columns,
  tableClassName,
  getRowID,
  selectedRowId,
  canReorder,
  dragStartIndex,
  dragEndIndex,
  floatingPillTop,
  onRowSelect,
  onRowClick,
  onRowKeyDown,
  onRowContextMenu,
  onGripContextMenu,
  onRowPointerDown,
  onGripPointerDown,
  onMoveRow,
  getRowCursorClass,
}: TableDesktopViewProps<T>) {
  return (
    <div ref={wrapperRef} className="relative hidden w-full md:block">
      <div className="w-full overflow-x-auto overscroll-x-contain rounded-t-[11px]">
        <table
          className={`${tableClassName} divide-y divide-slate-200 text-sm`}
        >
          <thead className="bg-slate-50">
            <tr>
              {canReorder && (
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
              const dropPosition =
                dragStartIndex !== null &&
                dragEndIndex === index &&
                dragStartIndex !== index
                  ? dragStartIndex < index
                    ? "after"
                    : "before"
                  : null;

              const rowHighlight = isDragging
                ? "bg-brand-100 ring-2 ring-inset ring-brand-500 [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-brand-600)]"
                : dropPosition === "after"
                  ? "bg-brand-50/90 [&>td]:border-b-2 [&>td]:border-brand-600"
                  : dropPosition === "before"
                    ? "bg-brand-50/90 [&>td]:border-t-2 [&>td]:border-brand-600"
                    : isSelected
                      ? "bg-brand-100/75 hover:bg-brand-100 [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-brand-500)]"
                      : "hover:bg-slate-200/75 hover:[&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-slate-400)]";

              return (
                <tr
                  key={rowId}
                  data-table-row-index={index}
                  tabIndex={onRowSelect ? 0 : undefined}
                  aria-selected={onRowSelect ? isSelected : undefined}
                  onPointerDown={(e) => onRowPointerDown(e, index)}
                  onContextMenu={onRowContextMenu}
                  onClick={onRowSelect ? () => onRowClick(el) : undefined}
                  onKeyDown={
                    onRowSelect ? (e) => onRowKeyDown(e, el) : undefined
                  }
                  style={{
                    WebkitTouchCallout: canReorder ? "none" : undefined,
                  }}
                  className={`transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 ${getRowCursorClass(isDragging)} ${rowHighlight}`}
                >
                  {canReorder && (
                    <td className="w-20 px-2 py-2 lg:w-24 lg:px-2.5 lg:py-2.5 xl:px-3">
                      <ReorderControls
                        variant="table"
                        index={index}
                        total={data.length}
                        isDragging={isDragging}
                        onGripPointerDown={(e) => onGripPointerDown(e, index)}
                        onGripContextMenu={onGripContextMenu}
                        onMoveUp={() => onMoveRow(index, index - 1)}
                        onMoveDown={() => onMoveRow(index, index + 1)}
                      />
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

      {dragStartIndex !== null && floatingPillTop !== null && (
        <MovingIndicator top={floatingPillTop} />
      )}
    </div>
  );
}
