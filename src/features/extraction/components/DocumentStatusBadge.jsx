import { Loader2 } from "lucide-react";
import { DOC_STATUS_BADGE, normalizeDocStatus } from "../utils/rakeExtractionStatus";

export default function DocumentStatusBadge({ status, uploading = false }) {
  const s = uploading ? "PROCESSING" : normalizeDocStatus(status);
  const meta = DOC_STATUS_BADGE[s] ?? DOC_STATUS_BADGE.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.cls}`}
    >
      {s === "PROCESSING" ? (
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
      ) : (
        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden />
      )}
      {meta.label}
    </span>
  );
}