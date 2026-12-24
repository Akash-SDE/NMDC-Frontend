import Modal from "../../../components/shared/Modal";
import {
  UniformFormField,
  uniformInputClass,
  uniformPrimaryButtonClass,
  uniformSecondaryButtonClass,
} from "../../../components/shared/UniformUi";
import DateTimeInput from "../../../components/shared/DateTimeInput";
import { formatDateTimeForTable } from "../../../utils/dateUtils";

export default function LoadingRecordEditModal({
  isOpen,
  mode,
  rakeNumber,
  inlineForm,
  stockpileOptions,
  manualLoadingTrackOptions,
  saving,
  saveDisabled,
  saveLabel,
  onClose,
  onSave,
  onFieldChange,
}) {
  const isAdjustment = mode === "adjust";
  const inputClass = uniformInputClass;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isAdjustment ? "Load adjustment" : "Edit loading record"}
      subtitle={rakeNumber ? `Rake ${rakeNumber}` : undefined}
      size="xl"
      overlayClassName="z-[110]"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            Rake details (read-only)
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <UniformFormField label="Rake Number">
              <input readOnly value={inlineForm.rakeNumber} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Wagon supply">
              <input readOnly value={inlineForm.wagonSupply} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="F-Note">
              <input readOnly value={inlineForm.fNote} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Siding">
              <input readOnly value={inlineForm.siding} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Route">
              <input readOnly value={inlineForm.route} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Customer">
              <input readOnly value={inlineForm.customer} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Destination">
              <input readOnly value={inlineForm.destination} className={`${inputClass} bg-white`} />
            </UniformFormField>
            <UniformFormField label="Offer time">
              <input
                readOnly
                value={formatDateTimeForTable(inlineForm.offerTime) || inlineForm.offerTime || "—"}
                className={`${inputClass} bg-white`}
              />
            </UniformFormField>
          </div>
        </div>

        {!isAdjustment ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              Loading operations
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <UniformFormField label="Placement time">
                <DateTimeInput
                  value={inlineForm.placementTime}
                  onChange={(next) => onFieldChange("placementTime", next)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Operator FTP">
                <input
                  value={inlineForm.operatorFtp}
                  onChange={(event) => onFieldChange("operatorFtp", event.target.value)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Wagon sick">
                <input
                  type="number"
                  min="0"
                  value={inlineForm.wagonSick}
                  onChange={(event) => onFieldChange("wagonSick", event.target.value)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Manual loading track">
                <select
                  value={inlineForm.manualLoadingTrack}
                  onChange={(event) => onFieldChange("manualLoadingTrack", event.target.value)}
                  className={inputClass}
                >
                  {manualLoadingTrackOptions.map((option) => (
                    <option key={option.value || "none"} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </UniformFormField>
              <UniformFormField label="Tonnage">
                <input
                  type="number"
                  value={inlineForm.tonnage}
                  onChange={(event) => onFieldChange("tonnage", event.target.value)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Stockpile">
                <select
                  value={inlineForm.stockpile}
                  onChange={(event) => onFieldChange("stockpile", event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select stockpile</option>
                  {stockpileOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </UniformFormField>
              <UniformFormField label="Completion time">
                <DateTimeInput
                  value={inlineForm.completionTime}
                  onChange={(next) => onFieldChange("completionTime", next)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Clearance time">
                <DateTimeInput
                  value={inlineForm.clearanceTime}
                  readOnly
                  className={`${inputClass} cursor-not-allowed bg-slate-100`}
                />
              </UniformFormField>
            </div>
          </div>
        ) : null}

        {isAdjustment ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              Adjustment
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <UniformFormField label="Overloaded wagons">
                <input
                  type="number"
                  value={inlineForm.overloadedWagons}
                  onChange={(event) => onFieldChange("overloadedWagons", event.target.value)}
                  className={inputClass}
                />
              </UniformFormField>
              <UniformFormField label="Weight removed">
                <input
                  type="number"
                  step="any"
                  value={inlineForm.weightRemoved}
                  onChange={(event) => onFieldChange("weightRemoved", event.target.value)}
                  className={inputClass}
                />
              </UniformFormField>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} disabled={saving} className={uniformSecondaryButtonClass}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saveDisabled}
            className={`${uniformPrimaryButtonClass} ${saveDisabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            {saving ? "Saving…" : saveLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}