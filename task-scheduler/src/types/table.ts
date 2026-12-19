import type { ReactNode } from "react";

type TableColumnBase = {
  id: string;
  header: ReactNode;
  headerDir?: "ltr" | "rtl";
  cellDir?: "ltr" | "rtl";
  headerClassName?: string;
  cellClassName?: string;
};

export type TableColumn<T> = TableColumnBase &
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

export type RowMoveResult = { ok: boolean; reason?: string } | void;

export type RowMoveHandler<T> = (source: T, target: T) => RowMoveResult;
