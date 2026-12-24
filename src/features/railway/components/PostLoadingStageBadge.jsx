import { CheckCircle2, Clock3, Hourglass } from "lucide-react";
import { formatDateTimeForTable } from "../../../utils/dateUtils";

const TONE_CLASS = {
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-800 [&_.stage-icon]:text-emerald-600",
  in_progress: "border-sky-200 bg-sky-50 text-sky-800 [&_.stage-icon]:text-sky-600",
  pending:
    "border-amber-200 bg-amber-50 text-amber-900 [&_.stage-icon]:text-amber-600",
  rejected: "border-rose-200 bg-rose-50 text-rose-800 [&_.stage-icon]:text-rose-600",
  muted: "border-slate-200 bg-slate-50 text-slate-500 [&_.stage-icon]:text-slate-400",
};

function StageIcon({ tone }) {
  const className = "stage-icon h-3.5 w-3.5 shrink-0";
  if (tone === "completed") return <CheckCircle2 className={className} strokeWidth={2.4} />;
  if (tone === "in_progress") return <Clock3 className={className} strokeWidth={2.4} />;
  if (tone === "pending") return <Hourglass className={className} strokeWidth={2.4} />;
  return <Hourglass className={className} strokeWidth={2.4} />;
}

export default function PostLoadingStageBadge({ label, tone, timestamp }) {
  const toneClass = TONE_CLASS[tone] ?? TONE_CLASS.pending;

  return (
    <div className="flex min-w-[132px] flex-col gap-1">
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none ${toneClass}`}
      >
        <StageIcon tone={tone} />
        {label}
      </span>
      {timestamp ? (
        <span className="pl-0.5 text-[11px] font-medium text-slate-500">
          {formatDateTimeForTable(timestamp)}
        </span>
      ) : null}
    </div>
  );
}