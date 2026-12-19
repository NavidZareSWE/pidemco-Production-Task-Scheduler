"use client";

import type {
  Key,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import ReorderControls, {
  MovingIndicator,
} from "@/components/common/ReorderControls";
import type { TableColumn } from "@/types/table";

type TableMobileListProps<T extends object> = {
  data: readonly T[];
  columns: readonly TableColumn<T>[];
  getRowID?: (row: T, index: number) => Key;
  selectedRowId?: Key | null;
  canReorder: boolean;
  dragStartIndex: number | null;
  dragEndIndex: number | null;
  onRowSelect?: (row: T) => void;
  onRowClick: (row: T) => void;
  onRowKeyDown: (event: ReactKeyboardEvent<HTMLElement>, row: T) => void;
  onRowContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  onRowPointerDown: (
    event: ReactPointerEvent<HTMLElement>,
    index: number,
  ) => void;
  onMoveRow: (fromIndex: number, toIndex: number) => void;
  getRowCursorClass: (isDragging: boolean) => string;
  renderMobileCard?: (row: T, index: number) => ReactNode;
};

export default function TableMobileList<T extends object>({
  data,
  columns,
  getRowID,
  selectedRowId,
  canReorder,
  dragStartIndex,
  dragEndIndex,
  onRowSelect,
  onRowClick,
  onRowKeyDown,
  onRowContextMenu,
  onRowPointerDown,
  onMoveRow,
  getRowCursorClass,
  renderMobileCard,
}: TableMobileListProps<T>) {
  return (
    <div className="divide-y divide-slate-200/80 md:hidden">
      {data.map((el, index) => {
        const rowId = getRowID !== undefined ? getRowID(el, index) : index;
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

        const cardHighlight = isDragging
          ? "z-10 bg-brand-100/90 shadow-md ring-2 ring-inset ring-brand-500"
          : dropPosition === "after"
            ? "bg-brand-50/90 border-b-2 border-b-brand-600"
            : dropPosition === "before"
              ? "bg-brand-50/90 border-t-2 border-t-brand-600"
              : isSelected
                ? "bg-brand-50/85 shadow-[inset_3px_0_0_0_var(--color-brand-500)]"
                : "bg-white hover:bg-slate-50/80";

        return (
          <article
            key={rowId}
            data-mobile-row-index={index}
            tabIndex={onRowSelect ? 0 : undefined}
            aria-current={onRowSelect && isSelected ? "true" : undefined}
            onPointerDown={(e) => onRowPointerDown(e, index)}
            onContextMenu={onRowContextMenu}
            onClick={onRowSelect ? () => onRowClick(el) : undefined}
            onKeyDown={onRowSelect ? (e) => onRowKeyDown(e, el) : undefined}
            style={{
              WebkitTouchCallout: canReorder ? "none" : undefined,
            }}
            className={`relative flex items-stretch gap-2.5 p-2.5 transition-colors duration-150 first:rounded-t-[11px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:gap-3 sm:p-3 ${getRowCursorClass(isDragging)} ${cardHighlight}`}
          >
            {isDragging && <MovingIndicator />}

            {canReorder && (
              <ReorderControls
                variant="mobile"
                index={index}
                total={data.length}
                onMoveUp={() => onMoveRow(index, index - 1)}
                onMoveDown={() => onMoveRow(index, index + 1)}
              />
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
  );
}
