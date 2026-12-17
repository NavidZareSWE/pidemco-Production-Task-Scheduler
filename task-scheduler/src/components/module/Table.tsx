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

  const handleDrop = (targetIndex: number) => {
    if (
      onRowMove &&
      dragStartIndex !== null &&
      dragStartIndex !== targetIndex
    ) {
      const result = onRowMove(data[dragStartIndex], data[targetIndex]);
      if (result && !result.ok) toast.error(result.reason || "Invalid move");
    }
    setDragStartIndex(null);
    setDragEndIndex(null);
  };

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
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
    <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table
          className={`${tableClassName} divide-y divide-slate-200 text-sm`}
        >
          <thead className="bg-slate-50">
            <tr>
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
