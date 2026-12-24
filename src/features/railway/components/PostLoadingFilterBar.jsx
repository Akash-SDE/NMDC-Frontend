import { useMemo } from "react";
import { RotateCcw, Search } from "lucide-react";
import { deriveColumnOptions } from "../../../hooks/useColumnFilters";

const fieldClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700 outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100";

export default function PostLoadingFilterBar({
  columns,
  filters,
  onFilterChange,
  onClear,
  rows = [],
}) {
  const optionsByKey = useMemo(() => {
    const map = {};
    for (const column of columns) {
      if (column.type === "select") map[column.key] = deriveColumnOptions(column, rows);
    }
    return map;
  }, [columns, rows]);

  const filterColumns = columns.filter((column) => column.type !== "none");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-6">
        {filterColumns.map((column) => {
          const value = filters[column.key] ?? "";
          const label = column.label ?? column.key;

          if (column.type === "select") {
            return (
              <label key={column.key} className="flex flex-col gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {label}
                </span>
                <select
                  value={value}
                  onChange={(e) => onFilterChange(column.key, e.target.value)}
                  className={`${fieldClass} cursor-pointer`}
                  aria-label={`Filter by ${label}`}
                >
                  <option value="">All</option>
                  {(optionsByKey[column.key] ?? []).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          }

          return (
            <label key={column.key} className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {label}
              </span>
              <input
                type="text"
                value={value}
                onChange={(e) => onFilterChange(column.key, e.target.value)}
                placeholder="Search…"
                className={fieldClass}
                aria-label={`Filter by ${label}`}
              />
            </label>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1d4ed8] px-4 text-[13px] font-bold text-white shadow-sm hover:bg-blue-700"
          title="Filters apply as you type"
        >
          <Search className="h-4 w-4" />
          Search
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  );
}