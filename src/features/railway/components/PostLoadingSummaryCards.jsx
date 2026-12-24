import { Building2, CheckCircle2, Cog, FileText, Hourglass, TrainFront } from "lucide-react";

const CARDS = [
  {
    key: "total",
    title: "Total Rakes",
    icon: TrainFront,
    shell: "border-[#1e3a8a] bg-gradient-to-br from-[#1e40af] to-[#1d4ed8] text-white",
    valueClass: "text-white",
    iconClass: "text-white/90",
    titleClass: "text-white/85",
  },
  {
    key: "withOperations",
    title: "With Railway Operations",
    icon: Hourglass,
    shell: "border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100 text-amber-950",
    valueClass: "text-amber-950",
    iconClass: "text-amber-700",
    titleClass: "text-amber-800/80",
  },
  {
    key: "withCw",
    title: "With C&W Check",
    icon: Cog,
    shell: "border-sky-200 bg-gradient-to-br from-sky-50 to-sky-100 text-sky-950",
    valueClass: "text-sky-950",
    iconClass: "text-sky-700",
    titleClass: "text-sky-800/80",
  },
  {
    key: "withCommercial",
    title: "With Commercial Check",
    icon: FileText,
    shell: "border-violet-200 bg-gradient-to-br from-violet-50 to-violet-100 text-violet-950",
    valueClass: "text-violet-950",
    iconClass: "text-violet-700",
    titleClass: "text-violet-800/80",
  },
  {
    key: "withNmdc",
    title: "With NMDC Check",
    icon: Building2,
    shell: "border-cyan-200 bg-gradient-to-br from-cyan-50 to-cyan-100 text-cyan-950",
    valueClass: "text-cyan-950",
    iconClass: "text-cyan-700",
    titleClass: "text-cyan-800/80",
  },
  {
    key: "cleared",
    title: "Cleared / Done",
    icon: CheckCircle2,
    shell: "border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-950",
    valueClass: "text-emerald-950",
    iconClass: "text-emerald-700",
    titleClass: "text-emerald-800/80",
  },
];

export default function PostLoadingSummaryCards({ counts }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {CARDS.map((card) => {
        const Icon = card.icon;
        const value = counts?.[card.key] ?? 0;
        return (
          <div key={card.key} className={`rounded-xl border px-4 py-3 shadow-sm ${card.shell}`}>
            <div className="flex items-start justify-between gap-2">
              <p className={`text-[11px] font-bold uppercase tracking-wide ${card.titleClass}`}>
                {card.title}
              </p>
              <Icon className={`h-5 w-5 shrink-0 ${card.iconClass}`} strokeWidth={2} />
            </div>
            <p className={`mt-2 text-[28px] font-extrabold leading-none ${card.valueClass}`}>
              {value}
            </p>
          </div>
        );
      })}
    </div>
  );
}