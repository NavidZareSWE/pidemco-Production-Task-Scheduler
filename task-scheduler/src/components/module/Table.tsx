import type { Key, ReactNode } from "react";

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
  getRowKey?: (row: T, index: number) => Key;
  emptyState?: ReactNode;
  footer?: ReactNode;
  tableClassName?: string;
};

export default function Table<T extends object>({
  data,
  columns,
  getRowKey,
  emptyState,
  footer,
  tableClassName = "min-w-full",
}: TableProps<T>) {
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
            {data.map((row, index) => (
              <tr
                key={getRowKey ? getRowKey(row, index) : index}
                className="transition-colors duration-150 hover:bg-slate-50/80"
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    dir={column.cellDir}
                    className={`whitespace-nowrap px-5 py-4 text-sm text-slate-700 ${column.cellClassName || ""}`}
                  >
                    {column.render
                      ? column.render(row, index)
                      : column.field !== undefined
                        ? (row[column.field] as ReactNode)
                        : null}
                  </td>
                ))}
              </tr>
            ))}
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
