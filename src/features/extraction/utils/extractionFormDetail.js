import { listRakes } from "../../../services/rakeManagementService";
import { findLoadingRecordByRakeId } from "../../../services/loadingManagementService";

function asResults(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.results)) return response.results;
  return [];
}

export function mapLoadingRecordToFormFields(loading) {
  if (!loading) return {};
  const dispatchRaw =
    loading.clearance_time ?? loading.completion_time ?? loading.placement_time ?? null;
  return {
    rake_number: loading.rake_number || "",
    fnote: loading.fnote ?? loading.f_note ?? "",
    f_note: loading.fnote ?? loading.f_note ?? "",
    customer_name: loading.customer_name || "",
    destination_name: loading.destination_name || "",
    dispatch_date: dispatchRaw,
    placement_date: loading.placement_time ?? null,
    oretype_name: loading.oretype_name ?? loading.ore_type_name ?? "",
    product_name: loading.oretype_name ?? loading.product_name ?? "",
  };
}

function mergeRakeManagementFields(detail, rakeRow) {
  if (!rakeRow) return detail;
  return {
    ...detail,
    rake_number: detail.rake_number || rakeRow.rake_number || "",
    fnote: detail.fnote || detail.f_note || rakeRow.fnote || "",
    f_note: detail.f_note || detail.fnote || rakeRow.fnote || "",
    customer_name: detail.customer_name || rakeRow.customer_name || "",
    destination_name: detail.destination_name || rakeRow.destination_name || "",
    oretype_name:
      detail.oretype_name ||
      rakeRow.oretype_name ||
      rakeRow.ore_type_name ||
      "",
    product_name:
      detail.product_name ||
      detail.oretype_name ||
      rakeRow.oretype_name ||
      "",
    dispatch_date:
      detail.dispatch_date ??
      detail.placement_date ??
      rakeRow.offertime ??
      rakeRow.offer_time ??
      null,
  };
}

/**
 * Merge extraction API detail (document slots) with load-management / rake master fields for the left form.
 */
export function composeExtractionFormDetail(extractionDetail, { loadingRecord, rakeMaster, listRow } = {}) {
  const fromLoading = mapLoadingRecordToFormFields(loadingRecord);
  const base = {
    ...(listRow || {}),
    ...fromLoading,
    ...(extractionDetail || {}),
  };

  let merged = {
    ...base,
    rake_id: extractionDetail?.rake_id ?? listRow?.rake_id ?? loadingRecord?.rake,
    rake_number:
      extractionDetail?.rake_number ||
      fromLoading.rake_number ||
      listRow?.rake_number ||
      "",
    invoice: extractionDetail?.invoice ?? listRow?.invoice,
    rr: extractionDetail?.rr ?? listRow?.rr,
    rtp: extractionDetail?.rtp ?? listRow?.rtp,
    status: extractionDetail?.status ?? listRow?.status,
  };

  merged = mergeRakeManagementFields(merged, rakeMaster);
  return merged;
}

export async function fetchExtractionFormDetail(rakeId, listRow, fetchRakeExtractionDetail) {
  const [extractionDetail, loadingRecord, rakeListResponse] = await Promise.all([
    fetchRakeExtractionDetail(rakeId),
    findLoadingRecordByRakeId(rakeId).catch(() => null),
    listRakes({ page_size: 1000 }).catch(() => ({ results: [] })),
  ]);

  const rakeMaster =
    asResults(rakeListResponse).find((r) => Number(r.id) === Number(rakeId)) ?? null;

  return composeExtractionFormDetail(extractionDetail, { loadingRecord, rakeMaster, listRow });
}