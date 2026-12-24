import { createRake, listRakes } from "../../../services/rakeManagementService";
import { createLoadingRecord } from "../../../services/loadingManagementService";

const LOADING_STATUS_IN_PROGRESS = 10;
const RAKE_STATUS_DRAFT = 5;

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

function toRakeId(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toIsoOrNull(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function buildRakeCreatePayload(offeringForm) {
  return {
    rake_number: String(offeringForm.rakeNumber || "").trim(),
    siding: toRakeId(offeringForm.siding),
    route: toRakeId(offeringForm.route),
    oretype: toRakeId(offeringForm.oreType),
    customer: toRakeId(offeringForm.customer),
    destination: toRakeId(offeringForm.destination),
    wagontype: toRakeId(offeringForm.wagonType),
    wagoncount: toRakeId(offeringForm.noOfWagons),
    fnote: String(offeringForm.fNote || "").trim() || null,
    offertime: offeringForm.offerTime ? new Date(offeringForm.offerTime).toISOString() : null,
    placement_time: offeringForm.placementTime
      ? new Date(offeringForm.placementTime).toISOString()
      : null,
    status: RAKE_STATUS_DRAFT,
  };
}

export function buildLoadingDraftPayload(rakeId, offeringForm) {
  const placementSource =
    offeringForm.placementTime || offeringForm.offerTime || new Date().toISOString();

  return {
    rake: Number(rakeId),
    placement_time: toIsoOrNull(placementSource),
    operator_ftp: "",
    wagon_sick: 0,
    manual_loading_track: null,
    tonnage: null,
    stockpile: null,
    completion_time: null,
    overloaded_wagons: 0,
    weight_removed: "0",
    status: LOADING_STATUS_IN_PROGRESS,
    is_submitted: false,
    is_disabled: false,
  };
}

export function resolveRakeIdFromCreateResponse(response, rakeNumber) {
  const direct = response?.id ?? response?.rake_id ?? response?.rakeId;
  if (direct != null && direct !== "") return Number(direct);
  return null;
}

export async function findRakeIdByNumber(rakeNumber) {
  const trimmed = String(rakeNumber || "").trim();
  if (!trimmed) return null;
  const response = await listRakes({ page_size: 1000 });
  const match = asResults(response).find(
    (row) => String(row.rake_number || "").trim() === trimmed,
  );
  return match?.id ?? null;
}

/**
 * Create rake then a loading-management row so the rake appears on the Loading list.
 */
export async function createRakeWithLoadingRow(offeringForm) {
  const rakePayload = buildRakeCreatePayload(offeringForm);
  const rakeResponse = await createRake(rakePayload);

  let rakeId = resolveRakeIdFromCreateResponse(rakeResponse, rakePayload.rake_number);
  if (rakeId == null) {
    rakeId = await findRakeIdByNumber(rakePayload.rake_number);
  }
  if (rakeId == null) {
    throw new Error("Rake was created but its id could not be resolved for loading.");
  }

  let loadingResponse = null;
  try {
    loadingResponse = await createLoadingRecord(
      buildLoadingDraftPayload(rakeId, offeringForm),
    );
  } catch (error) {
    const duplicate =
      /already exists|unique|duplicate/i.test(
        String(error?.response?.data?.detail || error?.message || ""),
      );
    if (!duplicate) {
      const wrapped = new Error(
        "Rake was created, but the loading row could not be created. Add loading manually from the worksheet.",
      );
      wrapped.cause = error;
      wrapped.rakeId = rakeId;
      throw wrapped;
    }
  }

  return {
    rakeId,
    loadingId: loadingResponse?.id ?? null,
    rakeResponse,
    loadingResponse,
  };
}