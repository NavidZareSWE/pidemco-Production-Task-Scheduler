"use client";

import { useState, type Key, type ReactNode } from "react";
import toast from "react-hot-toast";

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
  emptyState?: ReactNode;
  footer?: ReactNode;
  tableClassName?: string;
  onRowMove?: (source: T, target: T) => { ok: boolean; reason?: string } | void;
};

export default function Table<T extends object>({
  data,
  columns,
  getRowID,
  emptyState,
  footer,
  tableClassName = "min-w-full",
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
      if (result && !result.ok) toast.error(result.reason || "Invalid move");
    }
  };

  const handleDrop = (targetIndex: number) => {
    if (dragStartIndex !== null) moveRow(dragStartIndex, targetIndex);
    setDragStartIndex(null);
    setDragEndIndex(null);
  };

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white shadow-xs px-6 py-16 text-center">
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

      <div className="overflow-x-auto">
        <table
          className={`${tableClassName} divide-y divide-slate-200 text-sm`}
        >
          <thead className="bg-slate-50">
            <tr>
              {onRowMove !== undefined && (
                <th
                  scope="col"
                  aria-label="Reorder"
                  className="w-16 px-3 py-4"
                />
              )}
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  dir={column.headerDir}
                  className={`whitespace-nowrap px-5 py-4 text-left text-xs font-semibold text-slate-500 ${column.headerClassName || ""}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {data.map((el, index) => {
              const isDragging = dragStartIndex === index;
              const isOver =
                dragStartIndex !== null &&
                dragEndIndex === index &&
                dragStartIndex !== index;

              const rowHighlight = isDragging
                ? "opacity-40"
                : isOver
                  ? dragStartIndex < index
                    ? "bg-brand-50/60 [&>td]:border-b-2 [&>td]:border-brand-500"
                    : "bg-brand-50/60 [&>td]:border-t-2 [&>td]:border-brand-500"
                  : "hover:bg-slate-50/80";

              return (
                <tr
                  key={getRowID !== undefined ? getRowID(el, index) : index}
                  draggable={onRowMove !== undefined}
                  onDragStart={(e) => {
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
                    onRowMove ? "cursor-grab active:cursor-grabbing" : ""
                  } ${rowHighlight}`}
                >
                  {onRowMove !== undefined && (
                    <td className="w-16 px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          title="Drag to reorder"
                          className="inline-block h-4 w-4 shrink-0 bg-slate-400"
                          style={{
                            WebkitMaskImage: "url(/icons/grip.svg)",
                            maskImage: "url(/icons/grip.svg)",
                            WebkitMaskRepeat: "no-repeat",
                            maskRepeat: "no-repeat",
                            WebkitMaskPosition: "center",
                            maskPosition: "center",
                            WebkitMaskSize: "contain",
                            maskSize: "contain",
                          }}
                        />

                        <div className="flex flex-col">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveRow(index, index - 1)}
                            aria-label="Move row up"
                            title="Move up"
                            className="flex h-4 w-5 cursor-pointer items-center justify-center rounded text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                          >
                            <span
                              aria-hidden="true"
                              className="inline-block rotate-90 text-xs font-bold leading-none"
                            >
                              &lt;
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={index === data.length - 1}
                            onClick={() => moveRow(index, index + 1)}
                            aria-label="Move row down"
                            title="Move down"
                            className="flex h-4 w-5 cursor-pointer items-center justify-center rounded text-slate-400 transition-colors hover:bg-brand-50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                          >
                            <span
                              aria-hidden="true"
                              className="inline-block rotate-90 text-xs font-bold leading-none"
                            >
                              &gt;
                            </span>
                          </button>
                        </div>
                      </div>
                    </td>
                  )}

                  {columns.map((column) => (
                    <td
                      key={column.id}
                      dir={column.cellDir}
                      className={`whitespace-nowrap px-5 py-4 text-sm text-slate-700 ${column.cellClassName || ""}`}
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

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-3">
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
