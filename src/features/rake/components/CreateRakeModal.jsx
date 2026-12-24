import { useCallback, useEffect, useState } from "react";
import Modal from "../../../components/shared/Modal";
import {
  uniformPrimaryButtonClass,
  uniformSecondaryButtonClass,
} from "../../../components/shared/UniformUi";
import { getErrorMessage } from "../../../api/apiError";
import { createRake, listRakes } from "../../../services/rakeManagementService";
import { apiDateToDateTimeLocal } from "../../../utils/dateUtils";
import { useRakeOfferingForm } from "../hooks/useRakeOfferingForm";
import { useRakeFormLookups } from "../hooks/useRakeFormLookups";
import { assertUniqueFNoteOnRake } from "../utils/fNoteRakeValidation";
import {
  buildRakeCreatePayload,
  createRakeWithLoadingRow,
} from "../utils/rakeLoadingProvision";
import RakeOfferingCreateFields from "./RakeOfferingCreateFields";

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

function mapRakeRowsForValidation(results) {
  return results.map((item) => ({
    rakeId: item.id,
    rakeNumber: item.rake_number,
    fNote: item.fnote || "",
  }));
}

export default function CreateRakeModal({
  isOpen,
  onClose,
  onCreated,
  provisionLoadingRow = false,
}) {
  const { lookupOptions, createFNoteOption, getEdemandForFNote } = useRakeFormLookups({
    enabled: isOpen,
  });
  const { offeringForm, updateOffering, patchOffering, resetOfferingForm } = useRakeOfferingForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    resetOfferingForm();
    setError("");
  }, [isOpen, resetOfferingForm]);

  const handleFieldChange = useCallback(
    (field, value) => {
      if (field === "fNote") {
        const demand = getEdemandForFNote(value);
        const patch = { fNote: value };
        if (demand) {
          if (demand.customerId != null) patch.customer = String(demand.customerId);
          if (demand.destinationId != null) patch.destination = String(demand.destinationId);
          if (demand.oreTypeId != null) patch.oreType = String(demand.oreTypeId);
          const offerFromDemand = apiDateToDateTimeLocal(demand.date);
          if (offerFromDemand) patch.offerTime = offerFromDemand;
        }
        patchOffering(patch);
        return;
      }
      updateOffering(field, value);
    },
    [getEdemandForFNote, patchOffering, updateOffering],
  );

  async function handleSubmit(event) {
    event.preventDefault();
    const missingFields = [
      ["rake number", offeringForm.rakeNumber],
      ["siding", offeringForm.siding],
      ["route", offeringForm.route],
      ["ore type", offeringForm.oreType],
      ["customer", offeringForm.customer],
      ["destination", offeringForm.destination],
      ["wagon type", offeringForm.wagonType],
      ["wagon count", offeringForm.noOfWagons],
      ["offer time", offeringForm.offerTime],
    ]
      .filter(([, value]) => !String(value ?? "").trim())
      .map(([label]) => label);

    if (missingFields.length > 0) {
      setError(`Fill ${missingFields.join(", ")} before adding the rake.`);
      return;
    }

    setError("");
    setSaving(true);
    try {
      const existingResponse = await listRakes({ page_size: 1000 });
      const existingRows = mapRakeRowsForValidation(asResults(existingResponse));
      assertUniqueFNoteOnRake(existingRows, offeringForm.fNote);

      if (provisionLoadingRow) {
        const result = await createRakeWithLoadingRow(offeringForm);
        onCreated?.({
          rakeId: result.rakeId,
          loadingId: result.loadingId,
          rakeNumber: offeringForm.rakeNumber,
        });
      } else {
        await createRake(buildRakeCreatePayload(offeringForm));
        onCreated?.({ rakeNumber: offeringForm.rakeNumber });
      }
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create rake."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Rake"
      subtitle={
        provisionLoadingRow
          ? "Creates the rake and adds a loading worksheet row for this screen."
          : "Create a new offered rake with the same fields as Rake Management."
      }
      size="xl"
      overlayClassName="z-[110]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700">
            {error}
          </p>
        ) : null}

        <div className="pr-1">
          <RakeOfferingCreateFields
            offeringForm={offeringForm}
            onFieldChange={handleFieldChange}
            lookupOptions={lookupOptions}
            createFNoteOption={createFNoteOption}
            disabled={saving}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className={uniformSecondaryButtonClass}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={resetOfferingForm}
            disabled={saving}
            className={uniformSecondaryButtonClass}
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`${uniformPrimaryButtonClass} ${saving ? "cursor-not-allowed opacity-60" : ""}`}
          >
            {saving ? "Creating…" : provisionLoadingRow ? "Add Rake & Loading Row" : "Add Rake"}
          </button>
        </div>
      </form>
    </Modal>
  );
}