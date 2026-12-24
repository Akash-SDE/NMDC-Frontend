import { useMemo } from "react";
import {
  UniformFormField,
  uniformInputClass,
} from "../../../components/shared/UniformUi";
import CreatableLookupSelect from "../../../components/shared/CreatableLookupSelect";
import DateTimeInput from "../../../components/shared/DateTimeInput";

/**
 * Rake offering fields aligned with Rake Management inline create (all list columns except actions).
 */
export default function RakeOfferingCreateFields({
  offeringForm,
  onFieldChange,
  lookupOptions,
  createFNoteOption,
  inputClass = uniformInputClass,
  disabled = false,
}) {
  const fNoteSelectOptions = useMemo(() => {
    const notes = [offeringForm.fNote, ...(lookupOptions.fNotes ?? [])].filter(Boolean);
    return [...new Set(notes)].map((note) => ({ id: note, label: note }));
  }, [lookupOptions.fNotes, offeringForm.fNote]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
          Rake and movement
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <UniformFormField label="F-Note">
            <CreatableLookupSelect
              value={offeringForm.fNote}
              onChange={(fNote) => onFieldChange("fNote", fNote)}
              options={fNoteSelectOptions}
              placeholder="Select or create F-Note"
              className={inputClass}
              disabled={disabled}
              onCreateOption={
                createFNoteOption
                  ? (label) =>
                      createFNoteOption(label, {
                        customer: offeringForm.customer,
                        destination: offeringForm.destination,
                        oreType: offeringForm.oreType,
                      })
                  : undefined
              }
            />
          </UniformFormField>
          <UniformFormField label="Rake Number">
            <input
              type="text"
              value={offeringForm.rakeNumber}
              onChange={(event) => onFieldChange("rakeNumber", event.target.value)}
              placeholder="Enter rake number"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Siding">
            <CreatableLookupSelect
              value={offeringForm.siding}
              onChange={(id) => onFieldChange("siding", id)}
              options={lookupOptions.sidings}
              placeholder="Select siding"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Route">
            <CreatableLookupSelect
              value={offeringForm.route}
              onChange={(id) => onFieldChange("route", id)}
              options={lookupOptions.routes}
              placeholder="Select route"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Ore Type">
            <CreatableLookupSelect
              value={offeringForm.oreType}
              onChange={(id) => onFieldChange("oreType", id)}
              options={lookupOptions.oreTypes}
              placeholder="Select ore type"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Customer">
            <CreatableLookupSelect
              value={offeringForm.customer}
              onChange={(id) => onFieldChange("customer", id)}
              options={lookupOptions.customers}
              placeholder="Select customer"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Destination">
            <CreatableLookupSelect
              value={offeringForm.destination}
              onChange={(id) => onFieldChange("destination", id)}
              options={lookupOptions.destinations}
              placeholder="Select destination"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Wagon Type">
            <CreatableLookupSelect
              value={offeringForm.wagonType}
              onChange={(id) => onFieldChange("wagonType", id)}
              options={lookupOptions.wagonTypes}
              placeholder="Select wagon type"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Wagon Supply (No. of Wagons)">
            <input
              type="number"
              min="0"
              value={offeringForm.noOfWagons}
              onChange={(event) => onFieldChange("noOfWagons", event.target.value)}
              placeholder="Enter wagon count"
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
          Offering timing
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <UniformFormField label="Placement Time">
            <DateTimeInput
              value={offeringForm.placementTime}
              onChange={(next) => onFieldChange("placementTime", next)}
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Offer Time">
            <DateTimeInput
              value={offeringForm.offerTime}
              onChange={(next) => onFieldChange("offerTime", next)}
              className={inputClass}
              disabled={disabled}
            />
          </UniformFormField>
          <UniformFormField label="Status">
            <div className="flex h-10 items-center">
              <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                Draft
              </span>
            </div>
          </UniformFormField>
        </div>
      </div>
    </div>
  );
}