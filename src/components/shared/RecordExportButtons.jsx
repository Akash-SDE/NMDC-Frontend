import { FileDown, FileSpreadsheet } from "lucide-react";
import { uniformSecondaryButtonClass } from "./UniformUi";

export default function RecordExportButtons({
  onExportPdf,
  onExportExcel,
  disabled = false,
  selectedCount = 0,
  className = "",
}) {
  const scopeHint =
    selectedCount > 0
      ? `${selectedCount} selected`
      : "All filtered rows";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="hidden text-[11px] font-semibold text-slate-500 sm:inline" title={scopeHint}>
        Export {scopeHint}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={onExportPdf}
        className={`${uniformSecondaryButtonClass} inline-flex h-9 items-center gap-2 px-3 text-[12px] disabled:cursor-not-allowed disabled:opacity-50`}
        title="Save as PDF (print preview)"
      >
        <FileDown className="h-4 w-4" />
        PDF
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onExportExcel}
        className={`${uniformSecondaryButtonClass} inline-flex h-9 items-center gap-2 px-3 text-[12px] disabled:cursor-not-allowed disabled:opacity-50`}
        title="Download as Excel (.csv)"
      >
        <FileSpreadsheet className="h-4 w-4" />
        Excel
      </button>
    </div>
  );
}