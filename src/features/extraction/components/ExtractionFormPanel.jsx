import { FilePlus, Upload } from "lucide-react";
import {
  UniformFormField,
  UniformSectionCard,
  uniformInputClass,
  uniformSecondaryButtonClass,
} from "../../../components/shared/UniformUi";
import { fmtDate, getFileName } from "../utils/extractionFormat";
import { getRakeFNoteFromRow } from "../utils/documentUploadValidation";
import {
  canUploadSlot,
  DOCUMENT_TYPES,
  isSlotProcessing,
  normalizeDocStatus,
} from "../utils/rakeExtractionStatus";
import DocumentStatusBadge from "./DocumentStatusBadge";

const DOC_FIELDS = [
  {
    key: "rr",
    type: DOCUMENT_TYPES.RR,
    label: "Railway Receipt (RR)",
    placeholder: "Upload Railway Receipt (RR) (PDF, Max 10 MB)",
  },
  {
    key: "rtp",
    type: DOCUMENT_TYPES.RTP,
    label: "RTP",
    placeholder: "Upload RTP (PDF, Max 10 MB)",
  },
  {
    key: "invoice",
    type: DOCUMENT_TYPES.INVOICE,
    label: "Invoice",
    placeholder: "Upload Invoice (PDF, Max 10 MB)",
  },
];

function fieldValue(detail, key, format) {
  if (!detail) return "";
  const raw = detail[key];
  if (raw == null || raw === "") return "";
  return format ? format(raw) : String(raw);
}

export default function ExtractionFormPanel({
  className = "",
  selectedRakeId,
  detail,
  detailLoading,
  uploadingKey,
  fileInputsRef,
  onClearSelection,
  onTriggerUpload,
  onFileSelected,
}) {
  const rakeId = selectedRakeId;
  const formReady = Boolean(rakeId) && !detailLoading;
  const hasFormData = Boolean(rakeId) || Boolean(detail);

  return (
    <UniformSectionCard
      className={`${className} flex min-h-0 flex-col overflow-hidden`}
      leadingIcon={<FilePlus size={18} strokeWidth={2.2} />}
      title="Enter Rake Documents"
      subtitle="Select a rake from the list to load details, then upload Invoice, RR, and RTP."
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        <form
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            {detailLoading ? (
              <p className="py-6 text-center text-[13px] text-slate-500">Loading rake details…</p>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <UniformFormField label="Rake No.">
                    <input
                      readOnly
                      value={fieldValue(detail, "rake_number")}
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
                  <UniformFormField label="Dispatch Date">
                    <input
                      readOnly
                      value={
                        detail
                          ? fmtDate(
                              detail.dispatch_date ??
                                detail.placement_date ??
                                detail.offer_date,
                            )
                          : ""
                      }
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
                  <UniformFormField label="E-Demand No.">
                    <input
                      readOnly
                      value={getRakeFNoteFromRow(detail) || ""}
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
                  <UniformFormField label="Customer">
                    <input
                      readOnly
                      value={fieldValue(detail, "customer_name") || fieldValue(detail, "customer")}
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
                  <UniformFormField label="Destination">
                    <input
                      readOnly
                      value={
                        fieldValue(detail, "destination_name") ||
                        fieldValue(detail, "destination")
                      }
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
                  <UniformFormField label="Product / Ore Type">
                    <input
                      readOnly
                      value={
                        fieldValue(detail, "product_name") ||
                        fieldValue(detail, "oretype_name") ||
                        fieldValue(detail, "ore_type") ||
                        fieldValue(detail, "commodity_description")
                      }
                      placeholder="—"
                      className={`${uniformInputClass} bg-white`}
                    />
                  </UniformFormField>
              </div>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="shrink-0 border-b border-slate-100 bg-blue-50/90 px-4 py-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#102a57]">
                Document Details
              </p>
            </div>
            <div className="min-h-0 flex-1 space-y-0 overflow-y-auto p-4">
              {detailLoading ? (
                <p className="text-center text-[12px] text-slate-400">Loading documents…</p>
              ) : (
                DOC_FIELDS.map(({ key, type, label, placeholder }) => {
                  const slot = detail?.[key];
                  const status = normalizeDocStatus(slot?.status);
                  const inputKey = rakeId ? `${rakeId}-${type}` : `idle-${type}`;
                  const uploading = uploadingKey === inputKey;
                  const canUpload =
                    formReady &&
                    canUploadSlot(status) &&
                    !uploading &&
                    !isSlotProcessing(status);
                  const fileLabel = slot?.pdf_file ? getFileName(slot.pdf_file) : "";

                  return (
                    <div key={key} className="space-y-1.5 pb-4 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                          {label}
                        </span>
                        {rakeId ? (
                          <DocumentStatusBadge status={slot?.status} uploading={uploading} />
                        ) : null}
                      </div>
                      <div className="flex items-stretch gap-2">
                        <input
                          ref={(el) => {
                            fileInputsRef.current[inputKey] = el;
                          }}
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          disabled={!formReady}
                          onChange={(event) =>
                            rakeId ? onFileSelected(rakeId, type, event) : undefined
                          }
                        />
                        <div
                          className={`${uniformInputClass} flex min-w-0 flex-1 items-center truncate bg-slate-50 text-[13px] ${
                            fileLabel ? "font-medium text-slate-700" : "text-slate-400"
                          }`}
                          title={fileLabel || placeholder}
                        >
                          {fileLabel || placeholder}
                        </div>
                        <button
                          type="button"
                          data-write
                          disabled={!canUpload}
                          onClick={() => rakeId && onTriggerUpload(rakeId, type)}
                          title={
                            !rakeId
                              ? "Select a rake from the list first"
                              : canUpload
                                ? `Upload ${label}`
                                : `${label} upload unavailable`
                          }
                          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300`}
                        >
                          <Upload size={16} />
                        </button>
                      </div>
                      {slot?.error_message ? (
                        <p className="text-[11px] font-medium text-red-600">
                          {slot.error_message}
                        </p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>

        <div className="mt-auto flex shrink-0 justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClearSelection}
            disabled={!hasFormData}
            className={`${uniformSecondaryButtonClass} ${!hasFormData ? "cursor-not-allowed opacity-50" : ""}`}
          >
            Clear
          </button>
        </div>
      </div>
    </UniformSectionCard>
  );
}