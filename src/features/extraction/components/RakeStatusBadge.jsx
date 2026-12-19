import { RAKE_STATUS, RAKE_STATUS_BADGE } from "../utils/rakeExtractionStatus";

export default function RakeStatusBadge({ status }) {
  const s = (status || RAKE_STATUS.PENDING).toUpperCase();
  const meta = RAKE_STATUS_BADGE[s] ?? RAKE_STATUS_BADGE.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}