"use client";

import { useState, type Key, type ReactNode } from "react";
import toast from "react-hot-toast";
import MaskIcon from "@/components/common/MaskIcon";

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
};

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
}: TableProps<T>) {
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [dragEndIndex, setDragEndIndex] = useState<number | null>(null);

  const moveRow = (fromIndex: number, toIndex: number) => {
    if (
      onRowMove &&
      fromIndex !== toIndex &&
      toIndex >= 0 &&
      toIndex < data.length
    ) {
      const result = onRowMove(data[fromIndex], data[toIndex]);
      if (result && !result.ok) {
        toast.error(result.reason || "Invalid move", { duration: 6000 });
      }
    }
  };

  const handleDrop = (targetIndex: number) => {
    if (dragStartIndex !== null) moveRow(dragStartIndex, targetIndex);
    setDragStartIndex(null);
    setDragEndIndex(null);
  };

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white px-6 py-16 text-center shadow-xs">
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
    <div className="w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
      <div className="w-full overflow-x-auto">
        <table
          className={`${tableClassName} divide-y divide-slate-200 text-sm`}
        >
          <thead className="bg-slate-50">
            <tr>
              {onRowMove !== undefined && (
                <th
                  scope="col"
                  aria-label="Reorder"
                  className="w-24 px-2.5 py-3 text-left text-xs font-semibold tracking-wide text-slate-600"
                >
                  Order
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  dir={column.headerDir}
                  className={`whitespace-nowrap px-3 py-3 text-left text-xs font-semibold tracking-wide text-slate-600 ${column.headerClassName || ""}`}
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
                ? "opacity-40"
                : isOver
                  ? dragStartIndex < index
                    ? "bg-brand-100/75 [&>td]:border-b-2 [&>td]:border-brand-500"
                    : "bg-brand-100/75 [&>td]:border-t-2 [&>td]:border-brand-500"
                  : isSelected
                    ? "bg-brand-100/75 hover:bg-brand-100 [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-brand-500)]"
                    : "hover:bg-slate-200/75 hover:[&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-slate-400)]";

              return (
                <tr
                  key={rowId}
                  draggable={onRowMove !== undefined}
                  onClick={onRowSelect ? () => onRowSelect(el) : undefined}
                  onDragStart={(e) => {
                    if (!onRowMove) return;
                    e.dataTransfer.setData("text/plain", String(index));
                    setDragStartIndex(index);
                  }}
                  onDragOver={(e) => {
                    if (!onRowMove) return;
                    e.preventDefault();
                    if (dragEndIndex !== index) setDragEndIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(index);
                  }}
                  onDragEnd={() => {
                    setDragStartIndex(null);
                    setDragEndIndex(null);
                  }}
                  className={`transition-colors duration-150 ${
                    onRowMove
                      ? "cursor-grab active:cursor-grabbing"
                      : onRowSelect
                        ? "cursor-pointer"
                        : ""
                  } ${rowHighlight}`}
                >
                  {onRowMove !== undefined && (
                    <td className="w-24 px-2.5 py-2.5">
                      <div
                        className="flex items-stretch gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label="Drag to reorder"
                          title="Drag to reorder"
                          className="inline-flex w-9 shrink-0 cursor-grab items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 lg:w-8"
                        >
                          <MaskIcon src="/icons/grip.svg" className="h-4 w-4" />
                        </button>

                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveRow(index, index - 1)}
                            aria-label="Move row up"
                            title="Move up"
                            className="inline-flex h-7 w-9 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 lg:h-6 lg:w-8"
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
                            className="inline-flex h-7 w-9 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 shadow-xs transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/70 disabled:text-slate-300 disabled:shadow-none disabled:hover:border-slate-200 disabled:hover:bg-slate-100/70 disabled:hover:text-slate-300 disabled:active:scale-100 lg:h-6 lg:w-8"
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
                      className={`whitespace-nowrap px-3 py-3 text-sm text-slate-800 ${column.cellClassName || ""}`}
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

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-3">
        {footer || (
          <p className="text-xs text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-700">{data.length}</span>{" "}
            records
          </p>
        )}
      </div>
    </div>
  );
}
